/**
 * Maker payouts through Stripe Connect (Accounts v2).
 *
 * Makers set up payouts on Stripe's hosted pages (Account Links), on the web
 * or from the app. Each Maker gets one connected account with the
 * `recipient` configuration:
 * Tinkroo charges customers (destination charges) and Stripe moves the Maker's
 * share to this account. The account id lives only on the server, against the
 * Maker's row; it is never taken from the client.
 *
 * The settings below were agreed with Stripe and can't change once an account
 * exists: Express Dashboard, and Tinkroo collects Stripe's fees and covers
 * losses (negative balances) the Maker can't repay.
 */

import "server-only";
import { db } from "@web/db";
import { makerProfiles } from "@web/db/schema/makers";
import { getStripe } from "@web/lib/stripe";
import { and, eq, isNull } from "drizzle-orm";
import type Stripe from "stripe";

type Account = Stripe.V2.Core.Account;
export type PayoutsStatus = NonNullable<
  typeof makerProfiles.$inferSelect.payoutsStatus
>;

/** What the Maker sees about getting paid. */
export type Payouts = {
  /** Not started: no connected account yet. */
  started: boolean;
  status: PayoutsStatus | null;
  /** Payouts are on: Tinkroo can send this Maker money. */
  ready: boolean;
  /** Stripe needs more details from the Maker. */
  actionNeeded: boolean;
};

export const payoutsFromRow = (row?: {
  stripeAccountId: string | null;
  payoutsStatus: PayoutsStatus | null;
  payoutsActionNeeded: boolean;
}): Payouts => ({
  started: !!row?.stripeAccountId,
  status: row?.payoutsStatus ?? null,
  ready: row?.payoutsStatus === "active",
  actionNeeded: row?.payoutsActionNeeded ?? false,
});

/**
 * The readiness check. The only thing that says a Maker can be paid is the
 * `stripe_transfers` capability being `active`, never reaching the return page.
 */
function readPayouts(account: Account) {
  const status =
    account.configuration?.recipient?.capabilities?.stripe_balance
      ?.stripe_transfers?.status ?? null;
  const actionNeeded = (account.requirements?.entries ?? []).some(
    (e) =>
      e.awaiting_action_from === "user" &&
      (e.minimum_deadline?.status === "currently_due" ||
        e.minimum_deadline?.status === "past_due"),
  );
  return { status, actionNeeded };
}

const INCLUDE: Stripe.V2.Core.AccountRetrieveParams.Include[] = [
  "configuration.recipient",
  "requirements",
];

/**
 * Reads the account from Stripe and saves its payout status on the Maker it
 * belongs to. Returns false for an account this database doesn't know (prod
 * and local share one Stripe sandbox, so that's expected, not an error).
 */
export async function syncPayouts(accountId: string): Promise<boolean> {
  const account = await getStripe().v2.core.accounts.retrieve(accountId, {
    include: INCLUDE,
  });
  const { status, actionNeeded } = readPayouts(account);
  const updated = await db
    .update(makerProfiles)
    .set({
      payoutsStatus: status,
      payoutsActionNeeded: actionNeeded,
      payoutsSyncedAt: new Date(),
    })
    .where(eq(makerProfiles.stripeAccountId, accountId))
    .returning({ userId: makerProfiles.userId });
  return updated.length > 0;
}

/** "9123 4567" → "+6591234567"; anything else is left for onboarding to ask. */
function e164(phone: string | null) {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return `+${digits}`;
  if (digits.length === 8) return `+65${digits}`;
  return undefined;
}

/**
 * The Maker's connected account id, creating the account on first use with
 * what Tinkroo already knows prefilled. Needs the profile step saved first.
 */
async function ensureAccount(user: {
  id: string;
  email: string;
}): Promise<string> {
  const maker = await db.query.makerProfiles.findFirst({
    where: { userId: user.id },
  });
  if (!maker?.displayName || !maker.kind)
    throw new PayoutsError("Add your details first.");
  if (maker.stripeAccountId) return maker.stripeAccountId;

  const account = await getStripe().v2.core.accounts.create(
    {
      contact_email: user.email,
      contact_phone: e164(maker.phone),
      display_name: maker.displayName,
      dashboard: "express",
      defaults: {
        currency: "sgd",
        responsibilities: {
          fees_collector: "application",
          losses_collector: "application",
        },
        profile: {
          business_url: "https://tinkroo.com",
          doing_business_as: maker.displayName,
          product_description:
            "3D printing for customers who order through Tinkroo.",
        },
      },
      identity: {
        country: "sg",
        // A registered business could be a company or a sole proprietorship:
        // onboarding asks rather than us guessing
        entity_type: maker.kind === "individual" ? "individual" : undefined,
      },
      configuration: {
        recipient: {
          capabilities: {
            stripe_balance: { stripe_transfers: { requested: true } },
          },
        },
      },
      include: INCLUDE,
      metadata: { tinkroo_user_id: user.id },
    },
    // Two taps at once make one account, not two
    { idempotencyKey: `maker-account-${user.id}` },
  );

  // Only the first save wins; a racing request reads it back
  const { status, actionNeeded } = readPayouts(account);
  const saved = await db
    .update(makerProfiles)
    .set({
      stripeAccountId: account.id,
      payoutsStatus: status,
      payoutsActionNeeded: actionNeeded,
      payoutsSyncedAt: new Date(),
    })
    .where(
      and(
        eq(makerProfiles.userId, user.id),
        isNull(makerProfiles.stripeAccountId),
      ),
    )
    .returning({ id: makerProfiles.stripeAccountId });
  if (saved[0]?.id) return saved[0].id;
  const again = await db.query.makerProfiles.findFirst({
    where: { userId: user.id },
  });
  if (!again?.stripeAccountId)
    throw new Error(`Couldn't save Stripe account ${account.id}`);
  return again.stripeAccountId;
}

/**
 * A one-time link to Stripe's hosted pages for this Maker:
 * - `setup`: onboarding, or the details Stripe still needs (creates the
 *   account on first use).
 * - `dashboard`: the Express Dashboard, to see payouts and change bank details.
 *
 * Coming back through `returnUrl` doesn't mean payouts are on; the status is
 * always read from Stripe. Stripe sends the Maker to `refreshUrl` when the
 * link has expired or was already used, to get a fresh one.
 */
export async function createPayoutsLink(
  user: { id: string; email: string },
  kind: "setup" | "dashboard",
  urls: { refreshUrl: string; returnUrl: string },
): Promise<string> {
  const account = await ensureAccount(user);
  const link = await getStripe().v2.core.accountLinks.create({
    account,
    use_case:
      kind === "dashboard"
        ? {
            type: "account_dashboard",
            account_dashboard: { refresh_url: urls.refreshUrl },
          }
        : {
            type: "account_onboarding",
            account_onboarding: {
              refresh_url: urls.refreshUrl,
              return_url: urls.returnUrl,
              // Ask for everything up front, so Makers aren't stopped later
              collection_options: { fields: "eventually_due" },
            },
          },
  });
  return link.url;
}

/** A Maker-facing problem (shown as is), as opposed to a bug. */
export class PayoutsError extends Error {}
