import type { Route } from "next";
import { createLoader, createSerializer, parseAsBoolean } from "nuqs/server";

export const orderSearchParams = {
  /** Set when the request was just sent. */
  sent: parseAsBoolean.withDefault(false),
};

export const loadOrderSearchParams = createLoader(orderSearchParams);

type OrderRoute = Route<`/dashboard/orders/${string}`>;

export const serializeOrder = createSerializer<
  typeof orderSearchParams,
  OrderRoute,
  OrderRoute
>(orderSearchParams);
