import {
  createLoader,
  createSerializer,
  parseAsStringLiteral,
} from "nuqs/server";

export const payoutsStartSearchParams = {
  kind: parseAsStringLiteral(["setup", "dashboard"]).withDefault("setup"),
  /** "profile" to come back to Profile. */
  from: parseAsStringLiteral(["profile"]),
};

export const loadPayoutsStartSearchParams = createLoader(
  payoutsStartSearchParams,
);

export const serializePayoutsStart = createSerializer(payoutsStartSearchParams);
