import * as data from "@web/lib/data";
import type { NewOrderInput, NewRequestLine } from "@web/lib/data/types";
import * as z from "zod";
import { protectedProcedure, publicProcedure, router } from "./init";

/*
 * Customer procedures for the Expo app. They call the same data layer as the
 * web's server actions. That layer is still the in-memory mock and always acts
 * as the mock customer, not the signed-in user.
 */

const material = z.enum(["pla", "petg", "tpu"]);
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

    sendMessage: protectedProcedure
      .input(orderId.extend({ text: z.string().trim().min(1).max(2000) }))
      .mutation(({ input }) => data.sendOrderMessage(input.id, input.text)),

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
  }),
});

export type AppRouter = typeof appRouter;
