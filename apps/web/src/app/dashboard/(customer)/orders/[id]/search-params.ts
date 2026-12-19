import { createLoader, parseAsBoolean } from "nuqs/server";

export const orderSearchParams = {
  /** Set when the request was just sent. */
  sent: parseAsBoolean.withDefault(false),
};

export const loadOrderSearchParams = createLoader(orderSearchParams);
