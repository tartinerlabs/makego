import { createLoader, parseAsBoolean, parseAsString } from "nuqs/server";

export const requestsSearchParams = {
  /** The request just accepted. */
  accepted: parseAsString,
  /** The request just declined. */
  declined: parseAsString,
  /** Set when the Maker just went live. */
  live: parseAsBoolean.withDefault(false),
};

export const loadRequestsSearchParams = createLoader(requestsSearchParams);
