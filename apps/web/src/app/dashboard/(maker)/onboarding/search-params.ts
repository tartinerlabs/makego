import { createLoader, parseAsString, parseAsStringLiteral } from "nuqs/server";

export const SETUP_STEPS = [
  "profile",
  "printers",
  "filament",
  "pickup",
  "prices",
  "payouts",
] as const;

export const onboardingSearchParams = {
  // Old links say "printer"
  step: parseAsStringLiteral([...SETUP_STEPS, "printer"]),
  /** A printer id, or "new". */
  printer: parseAsString,
  /** "profile" to go back there. */
  from: parseAsStringLiteral(["profile"]),
  /** Set when going to Stripe failed. */
  payoutsError: parseAsString,
};

export const loadOnboardingSearchParams = createLoader(onboardingSearchParams, {
  urlKeys: { payoutsError: "payouts_error" },
});
