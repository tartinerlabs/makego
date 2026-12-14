import { boolean, snakeCase, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Choices for "What would you print first?" on the marketing page. */
export const waitlistInterests = [
  "Replacement parts",
  "Cosplay & props",
  "Home & desk",
  "Gifts",
  "Tabletop minis",
] as const;

/** Sign-ups from the marketing page. One row per email; joining again updates it. */
export const waitlistSignups = snakeCase.table("waitlist_signups", {
  id: uuid().primaryKey().defaultRandom(),
  /** Stored trimmed and lower-cased so the same person can't sign up twice. */
  email: text().notNull().unique(),
  wantsPrints: boolean().notNull(),
  isMaker: boolean().notNull(),
  printer: text(),
  area: text(),
  /** What a customer would print first, from the page's fixed list. */
  interests: text({ enum: waitlistInterests }).array().notNull().default([]),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
