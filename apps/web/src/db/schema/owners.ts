import { defineRelationsPart } from "drizzle-orm";
import {
  boolean,
  integer,
  primaryKey,
  snakeCase,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./auth";

/** A row here means the user is also a printer owner. */
export const ownerProfiles = snakeCase.table("owner_profiles", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text()
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  /** Shown to customers while they pick owners. */
  area: text().notNull(),
  /** Shown to the customer only after this owner accepts their order. */
  postalCode: text().notNull(),
  /** Self-reported until printer verification lands. */
  printer: text().notNull(),
  buildWidthMm: integer().notNull(),
  buildDepthMm: integer().notNull(),
  buildHeightMm: integer().notNull(),
  acceptingJobs: boolean().notNull().default(false),
  suspendedAt: timestamp(),
  suspendedReason: text(),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

/** One row per material and colour an owner can print with. */
export const ownerStock = snakeCase.table(
  "owner_stock",
  {
    ownerProfileId: uuid()
      .notNull()
      .references(() => ownerProfiles.id, { onDelete: "cascade" }),
    material: text({ enum: ["pla", "petg", "tpu"] }).notNull(),
    colourId: text().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.ownerProfileId, table.material, table.colourId],
    }),
  ],
);

export const ownerRelations = defineRelationsPart(
  { users, ownerProfiles, ownerStock },
  (r) => ({
    ownerProfiles: {
      user: r.one.users({
        from: r.ownerProfiles.userId,
        to: r.users.id,
      }),
      stock: r.many.ownerStock({
        from: r.ownerProfiles.id,
        to: r.ownerStock.ownerProfileId,
      }),
    },
    ownerStock: {
      ownerProfile: r.one.ownerProfiles({
        from: r.ownerStock.ownerProfileId,
        to: r.ownerProfiles.id,
      }),
    },
  }),
);
