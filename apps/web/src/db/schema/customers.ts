import { defineRelationsPart } from "drizzle-orm";
import { snakeCase, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./auth";

export const customerProfiles = snakeCase.table("customer_profiles", {
  userId: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** Used only to work out distance to owners; never shown to them. */
  postalCode: text(),
  /** When they last opened their notifications. */
  notificationsReadAt: timestamp(),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const customerRelations = defineRelationsPart(
  { users, customerProfiles },
  (r) => ({
    customerProfiles: {
      user: r.one.users({
        from: r.customerProfiles.userId,
        to: r.users.id,
      }),
    },
  }),
);
