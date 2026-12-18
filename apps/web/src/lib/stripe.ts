import Stripe from "stripe";

/** Pinned explicitly; webhook endpoints must be created on this version too. */
export const STRIPE_API_VERSION = "2026-11-18.endive";

let client: Stripe | undefined;

/** The one Stripe client for the server, made on first use. */
export function getStripe(): Stripe {
  if (client) return client;
  client = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
    apiVersion: STRIPE_API_VERSION,
    // Connection errors and 409/429/5xx are retried with exponential backoff
    maxNetworkRetries: 3,
    appInfo: { name: "Tinkroo", url: "https://tinkroo.com" },
  });
  return client;
}
