import * as data from "@web/lib/data";
import type { NewOrderInput } from "@web/lib/data/types";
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

export const appRouter = router({
  options: publicProcedure.query(() => data.getOrderOptions()),

  areaForPostalCode: publicProcedure
    .input(z.object({ postalCode: z.string() }))
    .query(({ input }) => data.getAreaForPostalCode(input.postalCode)),

  orders: router({
    list: protectedProcedure.query(() => data.listMyOrders()),

    byId: protectedProcedure
      .input(orderId)
      .query(({ input }) => data.getMyOrder(input.id)),

    create: protectedProcedure
      .input(newOrder)
      .mutation(({ input }) => data.createOrder(input)),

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
