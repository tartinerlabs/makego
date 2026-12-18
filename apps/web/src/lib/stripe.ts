import Stripe from "stripe";

/**
 * The one Stripe client for the server. Production and development both run
 * on the "Tinkroo sandbox" test account for now, so only test keys are allowed.
 */

/** Pinned explicitly; webhook endpoints must be created on this version too. */
export const STRIPE_API_VERSION = "2026-11-18.endive";

let client: Stripe | undefined;

/** Made on first use, so a missing key fails the request, not the build. */
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set.");
  if (!/^(sk|rk)_test_/.test(key))
    throw new Error(
      "Only Stripe test keys (sk_test_ or rk_test_) are allowed.",
    );
  client = new Stripe(key, {
    apiVersion: STRIPE_API_VERSION,
    // Connection errors and 409/429/5xx are retried with exponential backoff
    maxNetworkRetries: 3,
    appInfo: { name: "Tinkroo", url: "https://tinkroo.com" },
  });
  return client;
}
