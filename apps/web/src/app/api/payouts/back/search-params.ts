import {
  createLoader,
  createSerializer,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";

export const payoutsBackSearchParams = {
  /** An app address to go back into. */
  to: parseAsString,
  /** "profile" to go back to Profile. */
  from: parseAsStringLiteral(["profile"]),
};

export const loadPayoutsBackSearchParams = createLoader(
  payoutsBackSearchParams,
);

export const serializePayoutsBack = createSerializer(payoutsBackSearchParams);
