import * as data from "@web/lib/data";
import {
  COLOUR_SYSTEMS,
  MATERIAL_IDS,
  type MakerPrices,
  type MakerProfileInput,
  type NewOrderInput,
  type NewRequestLine,
  PRINTER_BRANDS,
  PRINTER_TECHNOLOGIES,
  type PrinterInput,
  RATING_TAGS,
  REPORT_REASONS,
} from "@web/lib/data/types";
import * as z from "zod";
import { protectedProcedure, publicProcedure, router } from "./init";

/*
 * Customer procedures for the Expo app. They call the same data layer as the
 * web's server actions. That layer is still the in-memory mock and always acts
 * as the mock customer, not the signed-in user.
 */

const material = z.enum(MATERIAL_IDS);
const travel = z.enum(["area", "km5", "km10"]);
const orderId = z.object({ id: z.string().min(1) });

const newOrder = z.object({
  title: z.string().trim().min(1),
  file: z.object({
    name: z.string().min(1),
    sizeBytes: z.number().int().nonnegative(),
    dimensionsMm: z.tuple([
      z.number().positive(),
      z.number().positive(),
      z.number().positive(),
    ]),
  }),
  material,
  colourId: z.string().min(1),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
  pickupArea: z.string().min(1),
  travel,
}) satisfies z.ZodType<NewOrderInput>;

const requestLine = z
  .object({
    name: z.string().trim().min(1),
    material,
    colourId: z.string().min(1),
    quantity: z.number().int().positive().max(20),
    sizeMm: z
      .tuple([
        z.number().positive(),
        z.number().positive(),
        z.number().positive(),
      ])
      .optional(),
    gramsEach: z.number().nonnegative().optional(),
    minutesEach: z.number().nonnegative().optional(),
    fileCount: z.number().int().nonnegative(),
    /** A model page on Printables, MakerWorld or Thingiverse; nothing is fetched from it. */
    sourceUrl: z
      .url({
        protocol: /^https$/,
        hostname:
          /^(?:www\.printables\.com|makerworld\.com|www\.thingiverse\.com)$/,
      })
      .optional(),
    note: z.string().optional(),
  })
  .refine((l) => l.sizeMm !== undefined || l.sourceUrl !== undefined, {
    message: "Send the size or the model link.",
  }) satisfies z.ZodType<NewRequestLine>;

const ownerIds = z.array(z.string().min(1)).min(1);

/*
 * Maker setup. Shapes only: the data layer checks the values and returns
 * { ok: false, error } with a message to show, as it does for the web forms.
 */

const makerProfile = z.object({
  displayName: z.string(),
  kind: z.enum(["individual", "business"]),
  uen: z.string().optional(),
  yearsExperience: z.number().optional(),
  hours: z.string().optional(),
  phone: z.string().optional(),
}) satisfies z.ZodType<MakerProfileInput>;

/** An image data URL; the data layer checks the type and the 400 KB limit. */
const photo = z.string().max(1_000_000);

const printer = z.object({
  brand: z.enum(PRINTER_BRANDS),
  model: z.string(),
  nickname: z.string().optional(),
  technology: z.enum(PRINTER_TECHNOLOGIES),
  buildVolumeMm: z.tuple([z.number(), z.number(), z.number()]),
  nozzlesMm: z.array(z.number()).optional(),
  multiColour: z.boolean(),
  colourSystem: z.enum(COLOUR_SYSTEMS).optional(),
  maxColours: z.number().optional(),
  multiMaterial: z.boolean().optional(),
  enclosed: z.boolean().optional(),
  layerHeightMm: z.tuple([z.number(), z.number()]).optional(),
  photos: z.object({
    printer: photo,
    serial: photo.optional(),
    print: photo.optional(),
  }),
}) satisfies z.ZodType<PrinterInput>;

const prices = z.object({
  minOrderCents: z.number(),
  setupFeeCents: z.number(),
  perGramCents: z.partialRecord(material, z.number()),
  longPrintPerHourCents: z.number(),
  multiColourPerModelCents: z.number(),
  urgentPercent: z.number(),
  bulk: z.object({ pieces: z.number(), totalCents: z.number() }).optional(),
}) satisfies z.ZodType<MakerPrices>;

export const appRouter = router({
  options: publicProcedure.query(() => data.getOrderOptions()),

  areaForPostalCode: publicProcedure
    .input(z.object({ postalCode: z.string() }))
    .query(({ input }) => data.getAreaForPostalCode(input.postalCode)),

  makers: router({
    /** Owners who can print a cart, or an expired or released order. */
    nearby: protectedProcedure
      .input(
        z.union([
          z.object({ orderId: z.string().min(1) }),
          z.object({ lines: z.array(requestLine).min(1) }),
        ]),
      )
      .query(({ input }) => data.listNearbyMakers(input)),

    /** One Maker's profile as customers see it. */
    byId: protectedProcedure
      .input(z.object({ id: z.string().min(1) }))
      .query(({ input }) => data.getMaker(input.id)),
  }),

  /**
   * The Maker setup form in the app. Requests, jobs and the profile page stay on the web.
   *
   * TODO: before launch, find the Maker from ctx.session.user.id and act only
   * on their data. The mock data layer always acts as the one mock Maker
   * (CURRENT_OWNER_ID), so for now any signed-in account reads and changes it,
   * as the customer procedures act as the mock customer.
   */
  maker: router({
    /** Everything the setup steps show, as the web's /owner/onboarding reads it. Saved photos come as SAVED_PHOTO. */
    setup: protectedProcedure.query(async () => {
      const [state, profile, options, printerModels] = await Promise.all([
        data.getOnboarding(),
        data.getOwnerProfile(),
        data.getOrderOptions(),
        data.getPrinterModels(),
      ]);
      return { state, profile, options, printerModels };
    }),

    /** One printer's photos, for its edit form; null if there's no such printer. */
    printerPhotos: protectedProcedure
      .input(z.object({ id: z.string().min(1) }))
      .query(({ input }) => data.getPrinterPhotos(input.id)),

    saveProfile: protectedProcedure
      .input(makerProfile)
      .mutation(({ input }) => data.saveMakerProfile(input)),

    addPrinter: protectedProcedure
      .input(printer)
      .mutation(({ input }) => data.addPrinter(input)),

    /** Send SAVED_PHOTO in place of a saved photo to keep it. */
    updatePrinter: protectedProcedure
      .input(z.object({ id: z.string().min(1), printer }))
      .mutation(({ input }) => data.updatePrinter(input.id, input.printer)),

    removePrinter: protectedProcedure
      .input(z.object({ id: z.string().min(1) }))
      .mutation(({ input }) => data.removePrinter(input.id)),

    /** Every material at once; materials left out are switched off. */
    saveFilament: protectedProcedure
      .input(
        z.array(
          z.object({
            material,
            colourIds: z.array(z.string()),
            spools: z.number().optional(),
          }),
        ),
      )
      .mutation(({ input }) => data.saveFilament(input)),

    savePickup: protectedProcedure
      .input(z.object({ postalCode: z.string(), area: z.string().optional() }))
      .mutation(({ input }) => data.updatePickupLocation(input)),

    savePrices: protectedProcedure
      .input(prices)
      .mutation(({ input }) => data.savePrices(input)),

    setAcceptingJobs: protectedProcedure
      .input(z.object({ on: z.boolean() }))
      .mutation(({ input }) => data.setAcceptingJobs(input.on)),
  }),

  notifications: router({
    /** Newest first, from the customer's orders and their makers' photos. */
    list: protectedProcedure.query(() => data.listMyNotifications()),

    markRead: protectedProcedure.mutation(() => data.markNotificationsRead()),
  }),

  orders: router({
    list: protectedProcedure.query(() => data.listMyOrders()),

    byId: protectedProcedure
      .input(orderId)
      .query(({ input }) => data.getMyOrder(input.id)),

    /** The chat with the order's maker. Opening it marks their messages read. */
    chat: protectedProcedure
      .input(orderId)
      .query(({ input }) => data.getMyOrderChat(input.id)),

    /** Text, a photo (a mock photo key for now), or both. */
    sendMessage: protectedProcedure
      .input(
        orderId
          .extend({
            text: z.string().trim().max(2000).optional(),
            photo: z.string().min(1).max(100).optional(),
          })
          .refine((m) => !!m.text || !!m.photo, {
            message: "Write a message or add a photo.",
          }),
      )
      .mutation(({ input }) =>
        data.sendOrderMessage(input.id, input.text, input.photo),
      ),

    /** Rate the maker of a collected order, once. */
    rate: protectedProcedure
      .input(
        orderId.extend({
          stars: z.number().int().min(1).max(5),
          tags: z.array(z.enum(RATING_TAGS)).max(RATING_TAGS.length),
          comment: z.string().trim().max(500).optional(),
        }),
      )
      .mutation(({ input: { id, ...rating } }) => data.rateOrder(id, rating)),

    create: protectedProcedure
      .input(newOrder)
      .mutation(({ input }) => data.createOrder(input)),

    /** Sends the cart as one request to the chosen owners. */
    send: protectedProcedure
      .input(z.object({ lines: z.array(requestLine).min(1), ownerIds }))
      .mutation(({ input }) => data.sendRequest(input)),

    /** Sends an expired or released order to new owners. */
    chooseAgain: protectedProcedure
      .input(orderId.extend({ ownerIds }))
      .mutation(({ input }) =>
        data.chooseMakersAgain(input.id, input.ownerIds),
      ),

    cancel: protectedProcedure
      .input(orderId)
      .mutation(({ input }) => data.cancelOrder(input.id)),

    changeTravel: protectedProcedure
      .input(orderId.extend({ travel }))
      .mutation(({ input }) => data.changeTravel(input.id, input.travel)),

    confirmCollected: protectedProcedure
      .input(orderId)
      .mutation(({ input }) => data.confirmCollected(input.id)),

    /** Pays the maker's total plus the service fee. Mock: nothing is charged. */
    pay: protectedProcedure
      .input(
        orderId.extend({ method: z.enum(["apple_pay", "google_pay", "card"]) }),
      )
      .mutation(({ input }) => data.payOrder(input.id, input.method)),

    /** Turns down the maker's price; the order goes back to choosing makers. */
    declinePrice: protectedProcedure
      .input(orderId)
      .mutation(({ input }) => data.declinePrice(input.id)),

    /** Reports a problem with a paid order. */
    report: protectedProcedure
      .input(
        orderId.extend({
          reason: z.enum(REPORT_REASONS),
          details: z.string().trim().max(1000).optional(),
        }),
      )
      .mutation(({ input }) =>
        data.reportProblem(input.id, input.reason, input.details),
      ),
  }),
});

export type AppRouter = typeof appRouter;
