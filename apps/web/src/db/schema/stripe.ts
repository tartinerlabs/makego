import { snakeCase, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Stripe events already handled, so a redelivered event does nothing.
 * Holds both snapshot (v1) and thin (v2) event ids.
 */
export const stripeEvents = snakeCase.table("stripe_events", {
  id: text().primaryKey(),
  type: text().notNull(),
  handledAt: timestamp().notNull().defaultNow(),
});
