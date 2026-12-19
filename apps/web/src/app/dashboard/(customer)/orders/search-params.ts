import { parseAsString, parseAsStringLiteral } from "nuqs/server";

export const ORDER_FILTERS = ["all", "active", "collected"] as const;

export const ordersSearchParams = {
  filter: parseAsStringLiteral(ORDER_FILTERS).withDefault("all"),
  search: parseAsString.withDefault(""),
};
