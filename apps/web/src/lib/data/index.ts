/**
 * The only module pages read data through.
 *
 * Maker setup (profile, printers, filament, pickup, prices, going live) is in
 * Postgres, for the signed-in account, with printer photos in the private
 * printer-photos bucket. Everything else still answers from the in-memory mock
 * store: requests and jobs act as the mock Maker, orders as the mock customer.
 * To connect the rest, keep these signatures and swap each body; pages,
 * components and actions should not need to change.
 *
 * Each read awaits `connection()` because real data is per-request: pages must
 * already wrap these reads in <Suspense>, exactly as they will with the API.
 */

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { db as postgres } from "@web/db";
import {
  makerPrinters,
  makerProfiles,
  makerStock,
} from "@web/db/schema/makers";
import { auth } from "@web/lib/auth";
import { formatSgd } from "@web/lib/format";
import {
  createPayoutsLink,
  type Payouts,
  PayoutsError,
  payoutsFromRow,
  syncPayouts,
} from "@web/lib/payouts";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  AREAS,
  type ChatRow,
  COLOURS,
  CURRENT_CUSTOMER_ID,
  CURRENT_OWNER_ID,
  db,
  type LineRow,
  MATERIALS,
  type OrderRow,
  type OwnerRow,
  POSTAL_SECTOR_AREA,
  PRINTER_MODELS,
  type PrinterRow,
  SERVICE_FEE_CENTS,
  type UserRow,
} from "./mock-store";
import type {
  ActionErrorCode,
  ActionResult,
  ChatState,
  Job,
  JobChat,
  JobGroup,
  JobStatus,
  JobStep,
  LineCheck,
  Maker,
  MakerPrices,
  MakerProfileInput,
  MaterialId,
  NearbyMakers,
  NewRequestLine,
  Order,
  OrderChat,
  OrderChatSummary,
  OrderLine,
  OrderNotification,
  OrderOptions,
  OrderStatus,
  OrderTotals,
  OwnerNavCounts,
  OwnerOnboarding,
  OwnerProfile,
  OwnerSummary,
  PaymentMethod,
  PrinterInput,
  PrinterModel,
  PrinterPhotos,
  Quote,
  RatingInput,
  ReadyOnOption,
  ReportReason,
  Request,
} from "./types";
import {
  COLOUR_SYSTEMS,
  NOZZLE_SIZES_MM,
  PRINTER_BRANDS,
  PRINTER_TECHNOLOGIES,
  RATING_TAGS,
  REPORT_REASONS,
  SAVED_PHOTO,
} from "./types";

export type * from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Chats are deleted this long after handover + collection, or after release/cancel. */
const CHAT_KEEP_MS = 7 * DAY_MS;

/** The customer pays within a day of acceptance to keep the maker's date. */
const PAY_WITHIN_MS = DAY_MS;

// ---------- shaping rows for each viewer ----------

function userRow(userId: string): UserRow {
  const u = db.users.find((x) => x.id === userId);
  if (!u) throw new Error(`Unknown user ${userId}`);
  return u;
}

/** First name + initial, e.g. "Ru Chern C." */
const displayName = (u: UserRow) => `${u.firstName} ${u.lastInitial}.`;

function ownerRow(userId: string): OwnerRow {
  const o = db.owners.find((x) => x.userId === userId);
  if (!o) throw new Error(`Unknown owner ${userId}`);
  return o;
}

/** "Bambu Lab P1S" */
const printerName = (p: Pick<PrinterRow, "brand" | "model">) =>
  p.brand === "Other" ? p.model : `${p.brand} ${p.model}`;

function ownerSummary(userId: string): OwnerSummary {
  const u = userRow(userId);
  const o = ownerRow(userId);
  return {
    id: u.id,
    name: displayName(u),
    initials: u.initials,
    area: o.area ?? u.area,
    printer: o.printers[0] ? printerName(o.printers[0]) : "",
    printsDone: o.printsDone,
  };
}

/** An owner as customers see them: never the UEN, phone or other private fields. */
function maker(userId: string, distanceKm: number): Maker {
  const o = ownerRow(userId);
  const summary = ownerSummary(userId);
  return {
    ...summary,
    distanceKm,
    areaCenter: o.areaCenter ?? { latitude: 0, longitude: 0 },
    displayName: o.profile?.displayName ?? summary.name,
    yearsExperience: o.profile?.yearsExperience,
    hours: o.profile?.hours,
    printers: o.printers.map((p) => ({
      brand: p.brand,
      model: p.model,
      buildVolumeMm: [...p.buildVolumeMm],
    })),
    stock: o.stock
      .filter((s) => s.colourIds.length > 0)
      .map((s) => ({
        material: s.material,
        colours: s.colourIds.map((id) => COLOURS[id]),
      })),
    makerSince: o.makerSince,
  };
}

function toLine(row: LineRow): OrderLine {
  return {
    id: row.id,
    name: row.name,
    material: row.material,
    colour: COLOURS[row.colourId],
    quantity: row.quantity,
    sizeMm: row.sizeMm,
    gramsEach: row.gramsEach,
    minutesEach: row.minutesEach,
    grams:
      row.gramsEach === undefined ? undefined : row.gramsEach * row.quantity,
    minutes:
      row.minutesEach === undefined
        ? undefined
        : row.minutesEach * row.quantity,
    sourceUrl: row.sourceUrl,
    fileCount: row.files.length,
    note: row.note,
  };
}

/**
 * Sum of each line's value × quantity. Undefined if any line lacks it (models
 * sent as a link), so a partial sum never reads as the whole job.
 */
function knownSum(lines: LineRow[], each: (l: LineRow) => number | undefined) {
  return lines.every((l) => each(l) !== undefined)
    ? lines.reduce((n, l) => n + (each(l) ?? 0) * l.quantity, 0)
    : undefined;
}

function totals(lines: LineRow[]): OrderTotals {
  const sides = lines.flatMap((l) => l.sizeMm ?? []);
  return {
    models: lines.length,
    pieces: lines.reduce((n, l) => n + l.quantity, 0),
    grams: knownSum(lines, (l) => l.gramsEach),
    minutes: knownSum(lines, (l) => l.minutesEach),
    fileCount: lines.reduce((n, l) => n + l.files.length, 0),
    largestMm: sides.length ? Math.max(...sides) : undefined,
  };
}

/**
 * Fits any one of the owner's printers in any orientation, and the material +
 * colour is in stock. A model sent as a link has no size: it counts as fitting
 * (with at least one printer) and the maker checks the link.
 */
function lineCheck(line: LineRow, owner: OwnerRow): LineCheck {
  const size = [...(line.sizeMm ?? [])].sort((a, b) => a - b);
  const stock = owner.stock.find((s) => s.material === line.material);
  return {
    fits: owner.printers.some((p) => {
      const volume = [...p.buildVolumeMm].sort((a, b) => a - b);
      return size.every((mm, i) => mm <= volume[i]);
    }),
    inStock: !!stock?.colourIds.includes(line.colourId),
  };
}

/** The reason this owner can't print the whole order, if any. */
function cantPrint(row: OrderRow, owner: OwnerRow) {
  for (const line of row.lines) {
    const check = lineCheck(line, owner);
    const material = MATERIALS.find((m) => m.id === line.material)?.name;
    if (!check.fits) return `${line.name} doesn't fit your printer`;
    if (!check.inStock)
      return `You don't have ${material} ${COLOURS[line.colourId].name} in stock`;
  }
  return undefined;
}

const nowIso = () => new Date().toISOString();

/** Requests nobody accepted in 24 h become Expired. */
function sweepExpired() {
  const now = Date.now();
  for (const row of db.orders) {
    if (row.status !== "requested" || !row.expiresAt) continue;
    if (Date.parse(row.expiresAt) > now) continue;
    row.status = "expired";
    row.updatedAt = row.expiresAt;
    row.events.push({ status: "expired", at: row.expiresAt });
    for (const c of row.candidates)
      if (c.state === "waiting" || c.state === "declined") c.state = "expired";
  }
}

// ---------- customer view ----------

/** The chat with the order's owner, or with the last owner who released it. */
function customerChatRow(row: OrderRow) {
  const ownerId = row.ownerId ?? row.releases.at(-1)?.ownerId;
  return ownerId
    ? db.chats.find((c) => c.orderId === row.id && c.ownerId === ownerId)
    : undefined;
}

function customerChatInfo(
  row: OrderRow,
  chat: ChatRow | undefined,
): { state: ChatState; deletesOn?: string } {
  if (!chat || chat.deletedOn)
    return { state: "deleted", deletesOn: chat?.deletedOn };
  let state: ChatState = "open";
  let from: string | undefined;
  // A released maker's chat stays closed, even after the order moves on.
  if (
    chat.closedAt ||
    chat.ownerId !== row.ownerId ||
    row.status === "released" ||
    row.status === "cancelled"
  ) {
    state = "read_only";
    from = chat.closedAt ?? row.updatedAt;
  } else if (row.handedOverAt && row.collectedAt) {
    state = "ending";
    from =
      Date.parse(row.handedOverAt) > Date.parse(row.collectedAt)
        ? row.handedOverAt
        : row.collectedAt;
  }
  if (!from || chat.disputeOpen) return { state };
  const deletesOn = new Date(Date.parse(from) + CHAT_KEEP_MS).toISOString();
  if (Date.parse(deletesOn) <= Date.now())
    return { state: "deleted", deletesOn };
  return { state, deletesOn };
}

const isFromOwner = (authorId: string) =>
  authorId !== "system" && authorId !== CURRENT_CUSTOMER_ID;

function customerChatSummary(row: OrderRow): OrderChatSummary | undefined {
  const chat = customerChatRow(row);
  if (!chat) return undefined;
  const { state, deletesOn } = customerChatInfo(row, chat);
  // Only an open or ending chat can be opened from the app, and so read.
  const unread =
    state === "deleted" || state === "read_only"
      ? 0
      : chat.messages.filter(
          (m) =>
            isFromOwner(m.authorId) &&
            (!chat.customerLastReadAt ||
              Date.parse(m.at) > Date.parse(chat.customerLastReadAt)),
        ).length;
  return { state, unread, deletesOn };
}

function toOrder(row: OrderRow): Order {
  const first = row.lines[0];
  const release = row.releases.at(-1);
  const withOwner =
    row.ownerId &&
    (row.status === "accepted" ||
      row.status === "printing" ||
      row.status === "ready");
  return {
    ...totals(row.lines),
    id: row.id,
    title: row.title,
    lines: row.lines.map(toLine),
    file: {
      name: first.files[0]?.name ?? first.name,
      sizeBytes: first.files.reduce((n, f) => n + f.sizeBytes, 0),
      dimensionsMm: first.sizeMm,
    },
    material: first.material,
    colour: COLOURS[first.colourId],
    quantity: first.quantity,
    notes: first.note,
    gramsEach: first.gramsEach,
    minutesEach: first.minutesEach,
    pickupArea: row.pickupArea,
    travel: row.travel,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    events: row.events,
    owner: row.ownerId ? ownerSummary(row.ownerId) : undefined,
    expectedReadyOn: row.readyOn,
    quote: row.ownerId && row.quote ? { ...row.quote } : undefined,
    serviceFeeCents: SERVICE_FEE_CENTS,
    payment: row.payment && { ...row.payment },
    payBy:
      row.status === "accepted" && !row.payment && row.acceptedAt
        ? new Date(Date.parse(row.acceptedAt) + PAY_WITHIN_MS).toISOString()
        : undefined,
    report: row.report && { ...row.report },
    pickup: withOwner
      ? {
          postalCode: ownerRow(row.ownerId as string).postalCode ?? "",
          window: row.status === "ready" ? row.pickupWindow : undefined,
        }
      : undefined,
    collectionCode: withOwner ? row.collectionCode : undefined,
    handedOverAt: row.handedOverAt,
    release: release && {
      ownerName: displayName(userRow(release.ownerId)),
      reason: release.reason,
      at: release.at,
      byCustomer: release.byCustomer,
    },
    round: row.round,
    candidates: row.candidates
      .map((c) => ({
        maker: maker(c.ownerId, c.distanceKm),
        state: c.state,
        note: c.note,
      }))
      .sort((a, b) => a.maker.distanceKm - b.maker.distanceKm),
    // Once a round has ended, its owners count as asked before too.
    askedBefore: (row.status === "expired" || row.status === "released"
      ? alreadyAsked(row)
      : row.askedBefore
    ).map((id) => maker(id, DISTANCE_KM[id] ?? 5)),
    sentAt: row.sentAt,
    expiresAt: row.expiresAt,
    acceptedAt: row.acceptedAt,
    printingAt: row.printingAt,
    readyAt: row.readyAt,
    collectedAt: row.collectedAt,
    cancelledAt: row.cancelledAt,
    chat: customerChatSummary(row),
    rating: row.rating && {
      orderId: row.id,
      stars: row.rating.stars,
      tags: [...row.rating.tags],
      comment: row.rating.comment,
      customerFirstName: userRow(row.customerId).firstName,
      at: row.rating.at,
    },
  };
}

const byUpdated = (a: { updatedAt: string }, b: { updatedAt: string }) =>
  b.updatedAt.localeCompare(a.updatedAt);

export async function getOrderOptions(): Promise<OrderOptions> {
  await connection();
  const colourIds = new Set(
    db.owners
      .filter((o) => o.acceptingJobs)
      .flatMap((o) => o.stock.flatMap((s) => s.colourIds)),
  );
  return {
    materials: MATERIALS,
    colours: Object.values(COLOURS).filter((c) => colourIds.has(c.id)),
    areas: AREAS,
  };
}

export async function listMyOrders(): Promise<Order[]> {
  await connection();
  sweepExpired();
  return db.orders
    .filter((o) => o.customerId === CURRENT_CUSTOMER_ID)
    .sort(byUpdated)
    .map(toOrder);
}

/** The order's chat. Opening it marks the maker's messages as read. */
export async function getMyOrderChat(id: string): Promise<OrderChat | null> {
  await connection();
  const row = myOrderRow(id);
  if (!row) return null;
  const chat = customerChatRow(row);
  const { state, deletesOn } = customerChatInfo(row, chat);
  if (!chat || state === "deleted")
    return { orderId: id, state: "deleted", messages: [], deletesOn };
  const firstUnreadId = chat.messages.find(
    (m) =>
      isFromOwner(m.authorId) &&
      (!chat.customerLastReadAt ||
        Date.parse(m.at) > Date.parse(chat.customerLastReadAt)),
  )?.id;
  chat.customerLastReadAt = nowIso();
  return {
    orderId: id,
    state,
    deletesOn,
    firstUnreadId,
    messages: chat.messages.map((m) => ({
      id: m.id,
      kind:
        m.authorId === "system"
          ? "system"
          : m.authorId === CURRENT_CUSTOMER_ID
            ? "mine"
            : "theirs",
      text: m.text,
      photo: m.photo,
      at: m.at,
    })),
  };
}

/** Sends a message, a photo (a mock photo key for now) or both to the order's maker. */
export async function sendOrderMessage(
  id: string,
  text = "",
  photo?: string,
): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  const chat = customerChatRow(row);
  const { state } = customerChatInfo(row, chat);
  if (!chat || state === "read_only" || state === "deleted")
    return fail("read_only", "Messages are closed for this order.");
  if (!text.trim() && !photo)
    return fail("invalid_input", "Write a message or add a photo.");
  const at = nowIso();
  chat.messages.push({
    id: `m${chat.messages.length + 1}`,
    authorId: CURRENT_CUSTOMER_ID,
    text: text.trim() || undefined,
    photo,
    at,
  });
  chat.customerLastReadAt = at;
  return ok;
}

export async function getMyOrder(id: string): Promise<Order | null> {
  await connection();
  sweepExpired();
  const row = db.orders.find(
    (o) => o.id === id && o.customerId === CURRENT_CUSTOMER_ID,
  );
  return row ? toOrder(row) : null;
}

/** First name of the owner who accepted at `at`: one who released it later, else the current owner. */
function acceptedBy(row: OrderRow, at: string) {
  const ownerId =
    row.releases.find((r) => r.acceptedAt === at)?.ownerId ?? row.ownerId;
  return ownerId ? userRow(ownerId).firstName : "A Maker";
}

/**
 * The customer's notifications, newest first, derived from their orders'
 * events and the photos their makers sent. Read once they opened the list
 * after it happened (or, for a photo, opened the chat).
 */
export async function listMyNotifications(): Promise<OrderNotification[]> {
  await connection();
  sweepExpired();
  const readAt = db.notificationsReadAt[CURRENT_CUSTOMER_ID];
  const seen = (at: string, since?: string) =>
    !!since && Date.parse(at) <= Date.parse(since);
  const items: OrderNotification[] = [];
  for (const row of db.orders) {
    if (row.customerId !== CURRENT_CUSTOMER_ID || row.status === "cancelled")
      continue;
    const add = (
      kind: OrderNotification["kind"],
      key: string,
      text: string,
      at: string,
      read = seen(at, readAt),
    ) =>
      items.push({
        id: `${row.id}-${kind}-${key}`,
        kind,
        orderId: row.id,
        code: row.id,
        text,
        at,
        read,
      });
    for (const e of row.events) {
      if (e.status === "accepted") {
        const name = acceptedBy(row, e.at);
        // A released owner's total is gone; only the current owner's shows.
        const isCurrent =
          !!row.ownerId && !row.releases.some((r) => r.acceptedAt === e.at);
        add(
          "accepted",
          e.at,
          isCurrent && row.quote
            ? `${name} accepted, total ${formatSgd(row.quote.totalCents)}`
            : `${name} accepted your request`,
          e.at,
        );
      } else if (e.status === "ready" && row.ownerId) {
        const owner = ownerSummary(row.ownerId);
        add(
          "ready",
          e.at,
          `Ready to collect from ${userRow(row.ownerId).firstName} in ${owner.area}`,
          e.at,
        );
      } else if (e.status === "expired") {
        add(
          "expired",
          e.at,
          "No one accepted in 24 h. Choose other Makers.",
          e.at,
        );
      } else if (e.status === "released") {
        const release = row.releases.find((r) => r.at === e.at);
        const name = release
          ? userRow(release.ownerId).firstName
          : "Your Maker";
        add(
          "released",
          e.at,
          `${name} released the order. Choose other Makers.`,
          e.at,
        );
      }
    }
    for (const chat of db.chats) {
      if (chat.orderId !== row.id || chat.deletedOn) continue;
      for (const m of chat.messages)
        if (m.photo && isFromOwner(m.authorId))
          add(
            "photo",
            m.id,
            `${userRow(m.authorId).firstName} sent a photo`,
            m.at,
            seen(m.at, readAt) || seen(m.at, chat.customerLastReadAt),
          );
    }
  }
  return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** A Maker's profile as customers see it. Null for an unknown id or the customer themself. */
export async function getMaker(id: string): Promise<Maker | null> {
  await connection();
  if (id === CURRENT_CUSTOMER_ID) return null;
  if (!db.owners.some((o) => o.userId === id)) return null;
  return maker(id, DISTANCE_KM[id] ?? 5);
}

// ---------- owner view ----------

const myCandidate = (row: OrderRow) =>
  row.candidates.find((c) => c.ownerId === CURRENT_OWNER_ID);

/** Rows that went to this owner as a request. Never the owner's own orders. */
function requestRows() {
  return db.orders.filter(
    (o) => o.customerId !== CURRENT_OWNER_ID && myCandidate(o),
  );
}

function requestState(row: OrderRow): Request["state"] {
  const c = myCandidate(row);
  if (!c) return "expired";
  if (c.state === "accepted") return "accepted";
  if (c.state === "expired" || row.status === "expired") return "expired";
  if (c.state === "cleared" || row.status !== "requested") return "cleared";
  if (c.state === "declined") return "declined";
  return "open";
}

function toRequest(row: OrderRow): Request {
  const owner = ownerRow(CURRENT_OWNER_ID);
  const state = requestState(row);
  return {
    ...totals(row.lines),
    id: row.id,
    title: row.title,
    lines: row.lines.map((l) => ({ ...toLine(l), check: lineCheck(l, owner) })),
    state,
    clearedBy:
      state === "cleared"
        ? row.status === "cancelled"
          ? "customer_cancelled"
          : "other_owner"
        : undefined,
    customerArea: userRow(row.customerId).area,
    distanceKm: myCandidate(row)?.distanceKm ?? 0,
    otherOwners: row.candidates.length - 1,
    clearedOwners: row.candidates.filter((c) => c.state === "cleared").length,
    sentAt: row.sentAt ?? row.createdAt,
    expiresAt: row.expiresAt ?? row.createdAt,
  };
}

/** Rows this owner accepted, including ones they released or the customer cancelled. */
function jobRows() {
  return db.orders.filter(
    (o) =>
      o.ownerId === CURRENT_OWNER_ID ||
      o.releases.some((r) => r.ownerId === CURRENT_OWNER_ID),
  );
}

function jobStatus(row: OrderRow): JobStatus {
  if (row.releases.some((r) => r.ownerId === CURRENT_OWNER_ID))
    return "released";
  return row.status as JobStatus;
}

function chatRow(orderId: string) {
  return db.chats.find(
    (c) => c.orderId === orderId && c.ownerId === CURRENT_OWNER_ID,
  );
}

function chatInfo(
  row: OrderRow,
  chat: ChatRow | undefined,
): { state: ChatState; deletesOn?: string } {
  if (!chat || chat.deletedOn)
    return { state: "deleted", deletesOn: chat?.deletedOn };
  const status = jobStatus(row);
  let state: ChatState = "open";
  let from: string | undefined;
  if (status === "released" || status === "cancelled") {
    state = "read_only";
    from = chat.closedAt ?? row.updatedAt;
  } else if (row.handedOverAt && row.collectedAt) {
    state = "ending";
    from = [row.handedOverAt, row.collectedAt].sort().at(-1);
  }
  if (!from || chat.disputeOpen) return { state };
  const deletesOn = new Date(Date.parse(from) + CHAT_KEEP_MS).toISOString();
  if (Date.parse(deletesOn) <= Date.now())
    return { state: "deleted", deletesOn };
  return { state, deletesOn };
}

const isTheirs = (authorId: string) =>
  authorId !== "system" && authorId !== CURRENT_OWNER_ID;

function unreadCount(chat: ChatRow | undefined) {
  if (!chat || chat.deletedOn) return 0;
  return chat.messages.filter(
    (m) =>
      isTheirs(m.authorId) &&
      (!chat.ownerLastReadAt || m.at > chat.ownerLastReadAt),
  ).length;
}

/** This owner's release of the row, if they released it. */
const myRelease = (row: OrderRow) =>
  row.releases.findLast((r) => r.ownerId === CURRENT_OWNER_ID);

function jobSteps(row: OrderRow, status: JobStatus): JobStep[] {
  // A released job shows this owner's own times, not a later owner's
  const release = status === "released" ? myRelease(row) : undefined;
  const reached: Omit<JobStep, "state">[] = release
    ? [
        { key: "accepted", label: "Accepted", at: release.acceptedAt },
        { key: "printing", label: "Printing", at: release.printingAt },
        { key: "ready", label: "Ready" },
        { key: "handed_over", label: "Handed over" },
      ]
    : [
        { key: "accepted", label: "Accepted", at: row.acceptedAt },
        { key: "printing", label: "Printing", at: row.printingAt },
        { key: "ready", label: "Ready", at: row.readyAt },
        { key: "handed_over", label: "Handed over", at: row.handedOverAt },
      ];
  const ended = status === "released" || status === "cancelled";
  const last = reached.findLastIndex((s) => s.at);
  return reached.map((s, i) => ({
    ...s,
    state: !s.at
      ? "todo"
      : i === last && !ended && s.key !== "handed_over"
        ? "current"
        : "done",
  }));
}

/** The owner's view. Never includes the collection code. */
function toJob(row: OrderRow): Job {
  const customer = userRow(row.customerId);
  const status = jobStatus(row);
  const chat = chatRow(row.id);
  const release = status === "released" ? myRelease(row) : undefined;
  const chatState = chatInfo(row, chat);
  return {
    ...totals(row.lines),
    id: row.id,
    title: row.title,
    status,
    lines: row.lines.map(toLine),
    files: row.lines.flatMap((l) =>
      l.files.map((f) => ({ ...f, lineId: l.id, modelName: l.name })),
    ),
    printedLineIds: [...row.printedLineIds],
    customer: {
      id: customer.id,
      name: displayName(customer),
      firstName: customer.firstName,
      initials: customer.initials,
      area: customer.area,
      distanceKm: myCandidate(row)?.distanceKm ?? 0,
      ordersCount: db.orders.filter((o) => o.customerId === customer.id).length,
    },
    acceptedAt:
      (release ? release.acceptedAt : row.acceptedAt) ?? row.createdAt,
    readyOn: row.readyOn ?? "",
    quote: !release && row.quote ? { ...row.quote } : undefined,
    printingAt: release ? release.printingAt : row.printingAt,
    readyAt: release ? undefined : row.readyAt,
    pickupWindow: release ? undefined : row.pickupWindow,
    handedOverAt: row.handedOverAt,
    collectedAt: row.collectedAt,
    release: release && { reason: release.reason, at: release.at },
    cancelledAt: row.cancelledAt,
    steps: jobSteps(row, status),
    unread: unreadCount(chat),
    chatState: chatState.state,
    chatDeletesOn: chatState.deletesOn,
  };
}

/** Open requests for this owner, plus "accepted by someone else" cards not yet dismissed. Newest first. */
export async function listRequests(): Promise<Request[]> {
  await connection();
  sweepExpired();
  return requestRows()
    .filter((o) => {
      const state = requestState(o);
      return (
        state === "open" || (state === "cleared" && !myCandidate(o)?.dismissed)
      );
    })
    .sort((a, b) => (b.sentAt ?? "").localeCompare(a.sentAt ?? ""))
    .map(toRequest);
}

/** Any request sent to this owner, in any state. Null if it never went to them. */
export async function getRequest(id: string): Promise<Request | null> {
  await connection();
  sweepExpired();
  const row = requestRows().find((o) => o.id === id);
  return row ? toRequest(row) : null;
}

/** Three days the owner can pick when accepting, one marked as suggested from the print time. */
export async function getReadyOnOptions(id: string): Promise<ReadyOnOption[]> {
  await connection();
  const row = requestRows().find((o) => o.id === id);
  const minutes = (row && totals(row.lines).minutes) ?? 0;
  const suggested = Math.min(3, Math.max(1, Math.ceil(minutes / 600)));
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Singapore",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const labels = ["Tomorrow", "In 2 days", "In 3 days"] as const;
  return labels.map((label, i) => ({
    isoDate: iso.format(new Date(Date.now() + (i + 1) * DAY_MS)),
    label,
    suggested: i + 1 === suggested,
  }));
}

const GROUPS: { key: JobGroup["key"]; title: string; has: JobStatus[] }[] = [
  { key: "ready", title: "Ready to collect", has: ["ready"] },
  { key: "printing", title: "Printing", has: ["printing"] },
  { key: "accepted", title: "Accepted", has: ["accepted"] },
  { key: "collected", title: "Collected", has: ["collected"] },
  {
    key: "closed",
    title: "Released or cancelled",
    has: ["released", "cancelled"],
  },
];

/** My jobs, grouped Ready, Printing, Accepted, Collected, Released or cancelled. Empty groups left out. */
export async function listMyJobs(): Promise<JobGroup[]> {
  await connection();
  const jobs = jobRows().sort(byUpdated).map(toJob);
  return GROUPS.map(({ key, title, has }) => ({
    key,
    title,
    jobs: jobs.filter((j) => has.includes(j.status)),
  })).filter((g) => g.jobs.length > 0);
}

/** A job this owner accepted (including released or cancelled ones). */
export async function getJob(id: string): Promise<Job | null> {
  await connection();
  const row = jobRows().find((o) => o.id === id);
  return row ? toJob(row) : null;
}

/** The job's chat. Opening it marks the customer's messages as read. */
export async function getJobChat(id: string): Promise<JobChat | null> {
  await connection();
  const row = jobRows().find((o) => o.id === id);
  if (!row) return null;
  const chat = chatRow(id);
  const { state, deletesOn } = chatInfo(row, chat);
  const customer = userRow(row.customerId);
  const deleted = state === "deleted" || !chat;
  const messages = deleted
    ? []
    : chat.messages.map((m) => ({
        id: m.id,
        kind:
          m.authorId === "system"
            ? ("system" as const)
            : m.authorId === CURRENT_OWNER_ID
              ? ("mine" as const)
              : ("theirs" as const),
        text: m.text,
        photo: m.photo,
        at: m.at,
      }));
  const firstUnreadId = deleted
    ? undefined
    : chat.messages.find(
        (m) =>
          isTheirs(m.authorId) &&
          (!chat.ownerLastReadAt || m.at > chat.ownerLastReadAt),
      )?.id;
  if (chat && !deleted) chat.ownerLastReadAt = nowIso();
  return {
    jobId: id,
    state,
    messages,
    firstUnreadId,
    deletesOn,
    disputeOpen: chat?.disputeOpen ?? false,
    customer: {
      id: customer.id,
      name: displayName(customer),
      firstName: customer.firstName,
      initials: customer.initials,
    },
  };
}

// ---------- Maker setup: Postgres and the printer-photos bucket ----------

type MakerRecord = typeof makerProfiles.$inferSelect & {
  printers: (typeof makerPrinters.$inferSelect)[];
  stock: (typeof makerStock.$inferSelect)[];
};

const PHOTO_BUCKET = "printer-photos";
/** How long a link to a printer photo works. */
const PHOTO_LINK_SECONDS = 15 * 60;

/** Reads the bucket's credentials, endpoint and region from the AWS_* variables Neon sets. */
const photoStore = new S3Client({ forcePathStyle: true });

const isUuid = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/**
 * The account the request is from. The tRPC maker procedures already require
 * one; on the web, a missing or expired session goes to log in.
 */
async function signedInUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  return session.user;
}

/** The Maker's saved setup, or undefined before their first save. */
async function loadMaker(userId: string): Promise<MakerRecord | undefined> {
  return postgres.query.makerProfiles.findFirst({
    where: { userId },
    with: {
      printers: { orderBy: { createdAt: "asc" } },
      stock: true,
    },
  });
}

/** Makes the Maker row on the first save of any setup step. */
async function ensureMaker(userId: string) {
  await postgres.insert(makerProfiles).values({ userId }).onConflictDoNothing();
}

/** A saved printer, with its photo keys in place of photos. */
function printerFromRecord(p: MakerRecord["printers"][number]): PrinterRow {
  return {
    id: p.id,
    brand: p.brand,
    model: p.model,
    nickname: p.nickname ?? undefined,
    technology: p.technology,
    buildVolumeMm: [p.buildWidthMm, p.buildDepthMm, p.buildHeightMm],
    nozzlesMm: p.nozzlesMm ?? undefined,
    multiColour: p.multiColour,
    colourSystem: p.colourSystem ?? undefined,
    maxColours: p.maxColours ?? undefined,
    multiMaterial: p.multiMaterial ?? undefined,
    enclosed: p.enclosed ?? undefined,
    layerHeightMm:
      p.layerHeightMinMm !== null && p.layerHeightMaxMm !== null
        ? [p.layerHeightMinMm, p.layerHeightMaxMm]
        : undefined,
    photos: {
      printer: p.printerPhotoKey,
      serial: p.serialPhotoKey ?? undefined,
      print: p.printPhotoKey ?? undefined,
    },
  };
}

/** A checked printer as table columns. Its photos must already be keys. */
const printerColumns = (p: PrinterRow) => ({
  brand: p.brand,
  model: p.model,
  nickname: p.nickname ?? null,
  technology: p.technology,
  buildWidthMm: p.buildVolumeMm[0],
  buildDepthMm: p.buildVolumeMm[1],
  buildHeightMm: p.buildVolumeMm[2],
  nozzlesMm: p.nozzlesMm ?? null,
  multiColour: p.multiColour,
  colourSystem: p.colourSystem ?? null,
  maxColours: p.maxColours ?? null,
  multiMaterial: p.multiMaterial ?? null,
  enclosed: p.enclosed ?? null,
  layerHeightMinMm: p.layerHeightMm?.[0] ?? null,
  layerHeightMaxMm: p.layerHeightMm?.[1] ?? null,
  printerPhotoKey: p.photos.printer,
  serialPhotoKey: p.photos.serial ?? null,
  printPhotoKey: p.photos.print ?? null,
});

/** The saved setup in the shape the setup checks use. */
function makerRow(userId: string, m: MakerRecord | undefined): OwnerRow {
  return {
    userId,
    area: m?.area ?? undefined,
    postalCode: m?.postalCode ?? undefined,
    profile:
      m?.displayName && m.kind
        ? {
            displayName: m.displayName,
            kind: m.kind,
            uen: m.uen ?? undefined,
            yearsExperience: m.yearsExperience ?? undefined,
            hours: m.hours ?? undefined,
            phone: m.phone ?? undefined,
          }
        : undefined,
    printers: m?.printers.map(printerFromRecord) ?? [],
    makerSince: (m?.createdAt ?? new Date()).toISOString().slice(0, 10),
    // Orders are still mock, so a real Maker has none yet
    printsDone: 0,
    acceptingJobs: m?.acceptingJobs ?? false,
    emailAlerts: m?.emailAlerts ?? true,
    stock:
      m?.stock.map((s) => ({
        material: s.material,
        spools: s.spools,
        colourIds: s.colourIds,
      })) ?? [],
    prices: m?.prices ?? undefined,
  };
}

/** Saves the new photos (data URLs) to the bucket and returns every photo as a key. */
async function storePhotos(
  userId: string,
  printerId: string,
  photos: PrinterPhotos,
): Promise<PrinterPhotos> {
  const store = async (slot: keyof PrinterPhotos) => {
    const photo = photos[slot];
    const match = photo && /^data:(image\/(\w+));base64,(.+)$/.exec(photo);
    if (!match) return photo;
    const key = `makers/${userId}/printers/${printerId}/${slot}-${crypto.randomUUID()}.${match[2] === "jpeg" ? "jpg" : match[2]}`;
    await photoStore.send(
      new PutObjectCommand({
        Bucket: PHOTO_BUCKET,
        Key: key,
        Body: Buffer.from(match[3], "base64"),
        ContentType: match[1],
      }),
    );
    return key;
  };
  const [printer, serial, print] = await Promise.all([
    store("printer"),
    store("serial"),
    store("print"),
  ]);
  return { printer: printer ?? "", serial, print };
}

/** Deletes photos no longer used. A failed delete only leaves a stray file. */
async function deletePhotos(keys: (string | undefined)[]) {
  await Promise.allSettled(
    keys
      .filter((key): key is string => !!key)
      .map((key) =>
        photoStore.send(
          new DeleteObjectCommand({ Bucket: PHOTO_BUCKET, Key: key }),
        ),
      ),
  );
}

/** "Ru Chern C." and "RC" from the account's name. */
function accountName(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  return {
    name: last
      ? `${words.slice(0, -1).join(" ")} ${last[0].toUpperCase()}.`
      : (words[0] ?? ""),
    initials: ((words[0]?.[0] ?? "") + (last?.[0] ?? "")).toUpperCase(),
  };
}

export async function getOwnerProfile(): Promise<OwnerProfile> {
  await connection();
  const user = await signedInUser();
  const [m, customer] = await Promise.all([
    loadMaker(user.id),
    postgres.query.customerProfiles.findFirst({ where: { userId: user.id } }),
  ]);
  const o = makerRow(user.id, m);
  return {
    id: user.id,
    ...accountName(user.name),
    area: o.area ?? "",
    printer: o.printers[0] ? printerName(o.printers[0]) : "",
    printsDone: o.printsDone,
    acceptingJobs: o.acceptingJobs,
    emailAlerts: o.emailAlerts,
    postalCode: o.postalCode ?? "",
    savedPostalCode: customer?.postalCode ?? "",
    buildVolumeMm: o.printers[0] ? [...o.printers[0].buildVolumeMm] : [0, 0, 0],
    profile: o.profile && structuredClone(o.profile),
    // Photos only as SAVED_PHOTO; getPrinterPhotos has them for one printer
    printers: o.printers.map((p) => ({
      ...structuredClone(p),
      photos: {
        printer: p.photos?.printer ? SAVED_PHOTO : "",
        serial: p.photos?.serial ? SAVED_PHOTO : undefined,
        print: p.photos?.print ? SAVED_PHOTO : undefined,
      },
    })),
    makerSince: o.makerSince,
    stock: o.stock.map((s) => ({
      material: s.material,
      spools: s.spools,
      colours: s.colourIds.map((id) => COLOURS[id]),
    })),
    prices: o.prices && structuredClone(o.prices),
  };
}

/** One of the Maker's printers' photos, for its edit form. */
export async function getPrinterPhotos(
  printerId: string,
): Promise<PrinterPhotos | null> {
  await connection();
  if (!isUuid(printerId)) return null;
  const user = await signedInUser();
  const printer = await postgres.query.makerPrinters.findFirst({
    where: { id: printerId, makerUserId: user.id },
  });
  if (!printer) return null;
  // Short-lived links to the private photos, for the edit form to show
  const link = (key: string | null) =>
    key
      ? getSignedUrl(
          photoStore,
          new GetObjectCommand({ Bucket: PHOTO_BUCKET, Key: key }),
          { expiresIn: PHOTO_LINK_SECONDS },
        )
      : undefined;
  const [photo, serial, print] = await Promise.all([
    link(printer.printerPhotoKey),
    link(printer.serialPhotoKey),
    link(printer.printPhotoKey),
  ]);
  return { printer: photo ?? "", serial, print };
}

function onboarding(o: OwnerRow, payouts: Payouts): OwnerOnboarding {
  const profile =
    !!o.profile?.displayName &&
    !!o.profile.kind &&
    (o.profile.kind !== "business" || !!o.profile.uen);
  const printers =
    o.printers.length > 0 && o.printers.every((p) => !!p.photos?.printer);
  const filament = o.stock.some((s) => s.colourIds.length > 0);
  const pickup = !!o.postalCode && !!o.area;
  const prices = !!o.prices;
  const doneCount = [
    profile,
    printers,
    filament,
    pickup,
    prices,
    payouts.ready,
  ].filter(Boolean).length;
  return {
    profile,
    printers,
    filament,
    pickup,
    prices,
    payouts: payouts.ready,
    payoutsStarted: payouts.started,
    payoutsActionNeeded: payouts.actionNeeded,
    doneCount,
    canGoLive: doneCount === 6,
    acceptingJobs: o.acceptingJobs,
  };
}

/** Printers to choose from in setup, each with its build volume. */
export async function getPrinterModels(): Promise<PrinterModel[]> {
  await connection();
  return PRINTER_MODELS;
}

export async function getOnboarding(): Promise<OwnerOnboarding> {
  await connection();
  const user = await signedInUser();
  const maker = await loadMaker(user.id);
  return onboarding(makerRow(user.id, maker), payoutsFromRow(maker));
}

export async function getOwnerNavCounts(): Promise<OwnerNavCounts> {
  await connection();
  sweepExpired();
  return {
    requests: requestRows().filter((o) => requestState(o) === "open").length,
    activeJobs: jobRows().filter((o) =>
      ["accepted", "printing", "ready"].includes(jobStatus(o)),
    ).length,
  };
}

/** Area shown to customers for a postal code, or null if it isn't one we cover. */
export async function getAreaForPostalCode(
  postalCode: string,
): Promise<string | null> {
  await connection();
  return areaFor(postalCode);
}

function areaFor(postalCode: string) {
  if (!/^\d{6}$/.test(postalCode)) return null;
  return POSTAL_SECTOR_AREA[postalCode.slice(0, 2)] ?? null;
}

/** Evening pickup windows an owner can offer, starting tomorrow. */
export async function getPickupWindowOptions(): Promise<string[]> {
  await connection();
  const fmt = new Intl.DateTimeFormat("en-SG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Singapore",
  });
  return [1, 2, 3].map((n) => {
    const label = fmt.format(new Date(Date.now() + n * DAY_MS));
    return `${label}, ${n === 2 ? "7–10 pm" : "6–9 pm"}`;
  });
}

// ---------- writes (called only from ../actions.ts) ----------

const ok = { ok: true, data: undefined } as const;

/** Highest total a maker can give for one order: S$ 10,000. */
const MAX_TOTAL_CENTS = 1_000_000;
/** Longest note a maker can add to their total. */
const NOTE_MAX = 300;
/** Highest single rate: S$ 1,000. */
const MAX_RATE_CENTS = 100_000;

const fail = (code: ActionErrorCode, error: string): ActionResult<never> => ({
  ok: false,
  code,
  error,
});

function setStatus(row: OrderRow, status: OrderStatus, at = nowIso()) {
  row.status = status;
  row.updatedAt = at;
  row.events.push({ status, at });
}

function postSystem(orderId: string, ownerId: string, text: string) {
  const chat = db.chats.find(
    (c) => c.orderId === orderId && c.ownerId === ownerId,
  );
  if (!chat) return;
  chat.messages.push({
    id: `m${chat.messages.length + 1}`,
    authorId: "system",
    text,
    at: nowIso(),
  });
}

const dayLabel = (at = new Date()) =>
  new Intl.DateTimeFormat("en-SG", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Singapore",
  }).format(at);

const timeLabel = (at = new Date()) =>
  new Intl.DateTimeFormat("en-SG", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Singapore",
  }).format(at);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// customer (temporary /orders harness)

const myOrderRow = (id: string) =>
  db.orders.find((o) => o.id === id && o.customerId === CURRENT_CUSTOMER_ID);

/** Mock distances from the signed-in customer to each owner. */
const DISTANCE_KM: Record<string, number> = {
  u_junhao: 0.8,
  u_weiming: 1.1,
  u_priya: 2.1,
  u_daniel: 2.6,
  u_hafiz: 3.2,
  u_siti: 3.4,
  u_farid: 3.4,
  u_hannah: 4.2,
  u_marcus: 4.6,
  u_grace: 6.1,
};

/** Most owners a customer can choose for a new request, and when choosing again. */
const MAX_MAKERS_FIRST = 3;
const MAX_MAKERS_AGAIN = 5;

const nextOrderId = () =>
  `TK-${Math.max(...db.orders.map((o) => Number(o.id.slice(3)))) + 1}`;

/** Why this owner can't print every line, in the customer's words. */
function customerReason(lines: LineRow[], owner: OwnerRow) {
  for (const line of lines) {
    const check = lineCheck(line, owner);
    const material =
      MATERIALS.find((m) => m.id === line.material)?.name ?? line.material;
    if (!check.fits) return `${line.name} too big for printer`;
    if (!check.inStock) {
      const hasMaterial = owner.stock.some(
        (s) => s.material === line.material && s.colourIds.length > 0,
      );
      return hasMaterial
        ? `No ${material} ${COLOURS[line.colourId]?.name ?? line.colourId}`
        : `No ${material}`;
    }
  }
  return undefined;
}

/** Owners taking requests, nearest first, never the customer themself. */
function nearbyMakers(lines: LineRow[], exclude: string[]): NearbyMakers {
  const nearby = db.owners
    .filter(
      (o) =>
        o.acceptingJobs &&
        o.printers.length > 0 &&
        o.userId !== CURRENT_CUSTOMER_ID &&
        !exclude.includes(o.userId),
    )
    .map((o) => ({
      reason: customerReason(lines, o),
      maker: maker(o.userId, DISTANCE_KM[o.userId] ?? 5),
    }))
    .sort((a, b) => a.maker.distanceKm - b.maker.distanceKm);
  return {
    eligible: nearby.filter((n) => !n.reason).map((n) => n.maker),
    ineligible: nearby.flatMap(({ maker, reason }) =>
      reason ? [{ maker, reason }] : [],
    ),
  };
}

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function toLineRow(line: NewRequestLine, index: number): LineRow {
  return {
    id: `l${index + 1}`,
    name: line.name,
    material: line.material,
    colourId: line.colourId,
    quantity: line.quantity,
    sizeMm: line.sizeMm,
    gramsEach: line.gramsEach,
    minutesEach: line.minutesEach,
    sourceUrl: line.sourceUrl,
    // A linked model has no files: the maker gets the link instead.
    files: line.sourceUrl
      ? []
      : Array.from({ length: Math.max(1, line.fileCount) }, (_, n) => ({
          name: `${slug(line.name)}-${n + 1}.stl`,
          sizeBytes: 0,
        })),
    note: line.note,
  };
}

/** Owners asked before, in this round, or who released it: never asked again. */
const alreadyAsked = (row: OrderRow) => [
  ...new Set([
    ...row.askedBefore,
    ...row.candidates.map((c) => c.ownerId),
    ...row.releases.map((r) => r.ownerId),
  ]),
];

/** Owners who can print a cart, or an expired or released order. */
export async function listNearbyMakers(
  input: { orderId: string } | { lines: NewRequestLine[] },
): Promise<NearbyMakers | null> {
  await connection();
  sweepExpired();
  if ("orderId" in input) {
    const row = myOrderRow(input.orderId);
    return row ? nearbyMakers(row.lines, alreadyAsked(row)) : null;
  }
  return nearbyMakers(input.lines.map(toLineRow), []);
}

/** Sends the whole cart as one request to up to 3 owners. */
export async function sendRequest(input: {
  lines: NewRequestLine[];
  ownerIds: string[];
}): Promise<ActionResult<{ id: string }>> {
  if (input.lines.length === 0)
    return fail("invalid_input", "Your cart is empty.");
  if (input.lines.some((l) => !Object.hasOwn(COLOURS, l.colourId)))
    return fail("invalid_input", "Pick one of the colours on offer.");
  const ownerIds = [...new Set(input.ownerIds)];
  if (ownerIds.length === 0 || ownerIds.length > MAX_MAKERS_FIRST)
    return fail("invalid_input", `Choose 1 to ${MAX_MAKERS_FIRST} Makers.`);
  const lines = input.lines.map(toLineRow);
  const { eligible } = nearbyMakers(lines, []);
  if (ownerIds.some((id) => !eligible.some((m) => m.id === id)))
    return fail(
      "invalid_input",
      "One of those Makers can't print this order. Choose again.",
    );
  const at = nowIso();
  const id = nextOrderId();
  db.orders.push({
    id,
    customerId: CURRENT_CUSTOMER_ID,
    title:
      lines.length > 1
        ? `${lines[0].name} and ${lines.length - 1} more`
        : lines[0].name,
    lines,
    pickupArea: userRow(CURRENT_CUSTOMER_ID).area,
    travel: "km5",
    status: "requested",
    createdAt: at,
    updatedAt: at,
    events: [{ status: "requested", at }],
    round: 1,
    candidates: ownerIds.map((ownerId) => ({
      ownerId,
      state: "waiting",
      distanceKm: DISTANCE_KM[ownerId] ?? 5,
    })),
    askedBefore: [],
    sentAt: at,
    expiresAt: new Date(Date.parse(at) + DAY_MS).toISOString(),
    printedLineIds: [],
    releases: [],
  });
  return { ok: true, data: { id } };
}

/** Sends an expired or released order to up to 5 new owners. */
export async function chooseMakersAgain(
  id: string,
  ownerIds: string[],
): Promise<ActionResult> {
  sweepExpired();
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (row.status !== "expired" && row.status !== "released")
    return fail("invalid_state", "This order is already with a Maker.");
  const chosen = [...new Set(ownerIds)];
  if (chosen.length === 0 || chosen.length > MAX_MAKERS_AGAIN)
    return fail("invalid_input", `Choose 1 to ${MAX_MAKERS_AGAIN} Makers.`);
  const asked = alreadyAsked(row);
  const { eligible } = nearbyMakers(row.lines, asked);
  if (chosen.some((ownerId) => !eligible.some((m) => m.id === ownerId)))
    return fail(
      "invalid_input",
      "One of those Makers can't print this order. Choose again.",
    );
  const at = nowIso();
  row.askedBefore = asked;
  row.round += 1;
  row.candidates = chosen.map((ownerId) => ({
    ownerId,
    state: "waiting",
    distanceKm: DISTANCE_KM[ownerId] ?? 5,
  }));
  row.sentAt = at;
  row.expiresAt = new Date(Date.parse(at) + DAY_MS).toISOString();
  setStatus(row, "requested", at);
  return ok;
}

export async function cancelOrder(id: string): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (
    !["requested", "expired", "released", "accepted", "printing"].includes(
      row.status,
    )
  )
    return fail("invalid_state", "This order can't be cancelled now.");
  const at = nowIso();
  if (row.ownerId) {
    const chat = db.chats.find(
      (c) => c.orderId === id && c.ownerId === row.ownerId,
    );
    if (chat) chat.closedAt = at;
    postSystem(
      id,
      row.ownerId,
      `${userRow(row.customerId).firstName} cancelled the order · ${dayLabel()} ${timeLabel()}`,
    );
  }
  for (const c of row.candidates)
    if (c.state === "waiting") c.state = "cleared";
  row.cancelledAt = at;
  setStatus(row, "cancelled", at);
  return ok;
}

/** The customer confirms they collected every piece. */
export async function confirmCollected(id: string): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (row.status !== "ready" || !row.handedOverAt)
    return fail("invalid_state", "The owner hasn't handed this over yet.");
  const at = nowIso();
  row.collectedAt = at;
  setStatus(row, "collected", at);
  if (row.ownerId) {
    ownerRow(row.ownerId).printsDone += 1;
    postSystem(
      id,
      row.ownerId,
      `${userRow(row.customerId).firstName} marked the order collected · ${dayLabel()} ${timeLabel()}`,
    );
  }
  return ok;
}

/** Longest comment on a rating. */
const RATING_COMMENT_MAX = 500;

/** Rate the maker of a collected order, once. */
export async function rateOrder(
  id: string,
  input: RatingInput,
): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (row.status !== "collected" || !row.ownerId)
    return fail("invalid_state", "You can rate your Maker after you collect.");
  if (row.rating)
    return fail("invalid_state", "You've already rated this order.");
  if (!Number.isInteger(input.stars) || input.stars < 1 || input.stars > 5)
    return fail("invalid_input", "Choose 1 to 5 stars.");
  if (input.tags.some((t) => !RATING_TAGS.includes(t)))
    return fail("invalid_input", "Choose from the tags shown.");
  const comment = input.comment?.trim();
  if (comment && comment.length > RATING_COMMENT_MAX)
    return fail(
      "invalid_input",
      `Keep your comment under ${RATING_COMMENT_MAX} characters.`,
    );
  row.rating = {
    stars: input.stars,
    tags: [...new Set(input.tags)],
    comment: comment || undefined,
    at: nowIso(),
  };
  return ok;
}

const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  apple_pay: "Apple Pay",
  google_pay: "Google Pay",
  card: "card",
};

/** Pays an accepted order: the maker's total plus the service fee. Mock: nothing is charged. */
export async function payOrder(
  id: string,
  method: PaymentMethod,
): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (row.status !== "accepted" || !row.quote || !row.ownerId)
    return fail("invalid_state", "This order isn't waiting for payment.");
  if (row.payment) return fail("invalid_state", "You've already paid.");
  const at = nowIso();
  row.payment = {
    method,
    at,
    totalCents: row.quote.totalCents + SERVICE_FEE_CENTS,
    receiptNumber: `R-${at.slice(0, 10).replaceAll("-", "")}-${id.slice(3)}`,
  };
  row.updatedAt = at;
  postSystem(
    id,
    row.ownerId,
    `${userRow(row.customerId).firstName} paid with ${PAYMENT_LABEL[method]} · ${dayLabel()} ${timeLabel()}`,
  );
  return ok;
}

/** The customer turns down the maker's price; the order goes back to choosing makers. */
export async function declinePrice(id: string): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (row.status !== "accepted" || !row.ownerId)
    return fail("invalid_state", "This order isn't waiting for payment.");
  if (row.payment)
    return fail(
      "invalid_state",
      "You've paid, so the price can't be declined.",
    );
  const at = nowIso();
  const ownerId = row.ownerId;
  row.releases.push({
    ownerId,
    reason: "You declined the price",
    at,
    acceptedAt: row.acceptedAt,
    byCustomer: true,
  });
  if (!row.askedBefore.includes(ownerId)) row.askedBefore.push(ownerId);
  row.ownerId = undefined;
  row.readyOn = undefined;
  row.quote = undefined;
  row.collectionCode = undefined;
  row.acceptedAt = undefined;
  setStatus(row, "released", at);
  const chat = db.chats.find((c) => c.orderId === id && c.ownerId === ownerId);
  if (chat) chat.closedAt = at;
  postSystem(
    id,
    ownerId,
    `${userRow(row.customerId).firstName} declined the price · ${dayLabel()} ${timeLabel()}`,
  );
  return ok;
}

const REPORT_DETAILS_MAX = 1000;

/** Reports a problem with a paid order. The maker's payout is held while it's open. */
export async function reportProblem(
  id: string,
  reason: ReportReason,
  details?: string,
): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (!row.payment || !row.ownerId)
    return fail("invalid_state", "You can report a problem once you've paid.");
  if (row.report)
    return fail("invalid_state", "You've already reported this order.");
  if (!REPORT_REASONS.includes(reason))
    return fail("invalid_input", "Choose what went wrong.");
  const text = details?.trim();
  if (reason === "other" && !text)
    return fail("invalid_input", "Tell us what went wrong.");
  if (text && text.length > REPORT_DETAILS_MAX)
    return fail(
      "invalid_input",
      `Keep it under ${REPORT_DETAILS_MAX} characters.`,
    );
  row.report = { reason, details: text || undefined, at: nowIso() };
  const chat = db.chats.find(
    (c) => c.orderId === id && c.ownerId === row.ownerId,
  );
  if (chat) chat.disputeOpen = true;
  return ok;
}

/** Marks every notification so far as read. */
export async function markNotificationsRead(): Promise<ActionResult> {
  db.notificationsReadAt[CURRENT_CUSTOMER_ID] = nowIso();
  return ok;
}

// owner: requests

/** Atomic: the first owner to accept gets the whole order; the others are cleared. */
export async function acceptRequest(
  id: string,
  readyOn: string,
  quote: Quote,
): Promise<ActionResult<{ id: string }>> {
  sweepExpired();
  const row = db.orders.find((o) => o.id === id);
  const mine = row && myCandidate(row);
  if (!row || !mine) return fail("not_found", "Request not found.");
  if (row.customerId === CURRENT_OWNER_ID)
    return fail("own_order", "You can't accept your own order.");
  if (row.ownerId === CURRENT_OWNER_ID)
    return fail("already_yours", "You've already accepted this order.");
  if (row.status === "cancelled")
    return fail("cancelled", "The customer cancelled this order.");
  if (row.status === "expired")
    return fail("expired", "This request expired before anyone accepted it.");
  if (row.status !== "requested" || mine.state === "cleared")
    return fail("taken", "Another owner accepted this first.");
  if (mine.state === "declined")
    return fail("invalid_state", "You declined this request.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(readyOn))
    return fail("invalid_input", "Choose when it will be ready.");
  if (
    !Number.isInteger(quote.totalCents) ||
    quote.totalCents <= 0 ||
    quote.totalCents > MAX_TOTAL_CENTS
  )
    return fail(
      "invalid_input",
      "Enter your total for this order, up to S$ 10,000.",
    );
  const note = quote.note?.trim();
  if (note && note.length > NOTE_MAX)
    return fail("invalid_input", `Keep the note under ${NOTE_MAX} characters.`);
  const owner = ownerRow(CURRENT_OWNER_ID);
  const reason = cantPrint(row, owner);
  if (reason) return fail("no_stock", `${reason}.`);

  const at = nowIso();
  row.ownerId = CURRENT_OWNER_ID;
  row.acceptedAt = at;
  row.readyOn = readyOn;
  row.quote = { totalCents: quote.totalCents, note: note || undefined };
  row.collectionCode = String(1000 + Math.floor(Math.random() * 9000));
  // Only owners still waiting are cleared; a decline stays a decline
  for (const c of row.candidates)
    if (c.ownerId === CURRENT_OWNER_ID) c.state = "accepted";
    else if (c.state === "waiting") c.state = "cleared";
  setStatus(row, "accepted", at);
  const t = totals(row.lines);
  db.chats.push({
    orderId: id,
    ownerId: CURRENT_OWNER_ID,
    disputeOpen: false,
    ownerLastReadAt: at,
    messages: [
      {
        id: "m1",
        authorId: "system",
        text: `Order ${id} accepted · ${plural(t.models, "model")}, ${plural(t.pieces, "piece")} · ${dayLabel()}`,
        at,
      },
    ],
  });
  return { ok: true, data: { id } };
}

export async function declineRequest(
  id: string,
  reason?: string,
): Promise<ActionResult> {
  sweepExpired();
  const row = requestRows().find((o) => o.id === id);
  const mine = row && myCandidate(row);
  if (!row || !mine) return fail("not_found", "Request not found.");
  if (requestState(row) !== "open")
    return fail("invalid_state", "This request is no longer open.");
  mine.state = "declined";
  mine.note = reason?.trim() || undefined;
  return ok;
}

/** Undo a decline while the request is still open. */
export async function undoDeclineRequest(id: string): Promise<ActionResult> {
  sweepExpired();
  const row = requestRows().find((o) => o.id === id);
  const mine = row && myCandidate(row);
  if (!row || !mine) return fail("not_found", "Request not found.");
  if (requestState(row) !== "declined")
    return fail("invalid_state", "This request is no longer open.");
  mine.state = "waiting";
  mine.note = undefined;
  return ok;
}

/** Hide a request another owner accepted first (or the customer cancelled). */
export async function dismissRequest(id: string): Promise<ActionResult> {
  const row = requestRows().find((o) => o.id === id);
  const mine = row && myCandidate(row);
  if (!row || !mine) return fail("not_found", "Request not found.");
  mine.dismissed = true;
  return ok;
}

// owner: jobs

const myJobRow = (id: string) =>
  db.orders.find((o) => o.id === id && o.ownerId === CURRENT_OWNER_ID);

export async function startPrinting(id: string): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "accepted")
    return fail("invalid_state", "This job isn't waiting to print.");
  if (!row.payment)
    return fail("invalid_state", "The customer hasn't paid yet.");
  const at = nowIso();
  row.printingAt = at;
  setStatus(row, "printing", at);
  postSystem(id, CURRENT_OWNER_ID, `Order ${id} printing · ${dayLabel()}`);
  return ok;
}

/** Tick a model off as printed (or untick it). */
export async function setLinePrinted(
  id: string,
  lineId: string,
  printed: boolean,
): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "accepted" && row.status !== "printing")
    return fail("invalid_state", "This job is past printing.");
  if (!row.lines.some((l) => l.id === lineId))
    return fail("invalid_input", "That model isn't in this order.");
  row.printedLineIds = row.printedLineIds.filter((x) => x !== lineId);
  if (printed) row.printedLineIds.push(lineId);
  row.updatedAt = nowIso();
  return ok;
}

export async function markReady(
  id: string,
  window: string,
): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "printing")
    return fail("invalid_state", "Start printing before marking it ready.");
  if (!row.lines.every((l) => row.printedLineIds.includes(l.id)))
    return fail(
      "invalid_state",
      `Tick all ${plural(row.lines.length, "model")} as printed first.`,
    );
  if (!window.trim()) return fail("invalid_input", "Choose a pickup window.");
  const at = nowIso();
  row.pickupWindow = window.trim();
  row.readyAt = at;
  setStatus(row, "ready", at);
  postSystem(
    id,
    CURRENT_OWNER_ID,
    `Order ${id} ready to collect · ${row.pickupWindow}`,
  );
  return ok;
}

/** Longest pickup window text. */
const WINDOW_MAX = 100;

/** Change the pickup time of a ready order, before handover. Tells the customer in chat. */
export async function changePickupWindow(
  id: string,
  window: string,
): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "ready" || row.handedOverAt)
    return fail(
      "invalid_state",
      "You can change the pickup time only while the order is waiting to be collected.",
    );
  const next = window.trim();
  if (!next) return fail("invalid_input", "Choose a pickup window.");
  if (next.length > WINDOW_MAX)
    return fail(
      "invalid_input",
      `Keep the pickup time under ${WINDOW_MAX} characters.`,
    );
  if (next === row.pickupWindow)
    return fail("invalid_input", "That's already the pickup time.");
  row.pickupWindow = next;
  row.updatedAt = nowIso();
  postSystem(id, CURRENT_OWNER_ID, `Pickup time changed · ${next}`);
  return ok;
}

/** The owner types the customer's 4-digit code; the server compares it. */
export async function confirmHandover(
  id: string,
  code: string,
): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "ready" || row.handedOverAt)
    return fail("invalid_state", "This job isn't waiting for handover.");
  if (!/^\d{4}$/.test(code.trim()))
    return fail("invalid_input", "Enter the 4-digit code.");
  if (code.trim() !== row.collectionCode)
    return fail(
      "wrong_code",
      `That code doesn't match. Ask ${userRow(row.customerId).firstName} to check their order page.`,
    );
  row.handedOverAt = nowIso();
  row.updatedAt = row.handedOverAt;
  postSystem(id, CURRENT_OWNER_ID, `Order ${id} handed over · ${timeLabel()}`);
  return ok;
}

/** Give the whole order back to the customer, with a reason. */
export async function releaseJob(
  id: string,
  reason: string,
): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "accepted" && row.status !== "printing")
    return fail(
      "invalid_state",
      "Only jobs you haven't finished can be released.",
    );
  if (!reason.trim())
    return fail("invalid_input", "Tell the customer why you're releasing it.");
  const at = nowIso();
  row.releases.push({
    ownerId: CURRENT_OWNER_ID,
    reason: reason.trim(),
    at,
    acceptedAt: row.acceptedAt,
    printingAt: row.printingAt,
  });
  if (!row.askedBefore.includes(CURRENT_OWNER_ID))
    row.askedBefore.push(CURRENT_OWNER_ID);
  row.ownerId = undefined;
  row.readyOn = undefined;
  row.quote = undefined;
  // Refunded in full.
  row.payment = undefined;
  row.collectionCode = undefined;
  row.printedLineIds = [];
  // The next owner starts their own steps
  row.acceptedAt = undefined;
  row.printingAt = undefined;
  row.readyAt = undefined;
  row.pickupWindow = undefined;
  setStatus(row, "released", at);
  const chat = chatRow(id);
  if (chat) chat.closedAt = at;
  postSystem(
    id,
    CURRENT_OWNER_ID,
    `You released the order · ${dayLabel()} ${timeLabel()}`,
  );
  return ok;
}

export async function sendChatMessage(
  id: string,
  text: string,
  photo?: string,
): Promise<ActionResult> {
  const row = jobRows().find((o) => o.id === id);
  if (!row) return fail("not_found", "Job not found.");
  const chat = chatRow(id);
  const { state } = chatInfo(row, chat);
  if (!chat || state === "read_only" || state === "deleted")
    return fail("read_only", "Messages are closed for this order.");
  if (!text.trim() && !photo)
    return fail("invalid_input", "Write a message or add a photo.");
  const at = nowIso();
  chat.messages.push({
    id: `m${chat.messages.length + 1}`,
    authorId: CURRENT_OWNER_ID,
    text: text.trim() || undefined,
    photo,
    at,
  });
  chat.ownerLastReadAt = at;
  return ok;
}

// owner: profile and onboarding

export async function setAcceptingJobs(on: boolean): Promise<ActionResult> {
  const user = await signedInUser();
  const maker = await loadMaker(user.id);
  if (
    on &&
    !onboarding(makerRow(user.id, maker), payoutsFromRow(maker)).canGoLive
  )
    return fail(
      "invalid_state",
      "Finish your profile, printers, filament, pickup area, prices and payouts first.",
    );
  await ensureMaker(user.id);
  await postgres
    .update(makerProfiles)
    .set({ acceptingJobs: on })
    .where(eq(makerProfiles.userId, user.id));
  return ok;
}

/** App schemes Stripe may send a Maker back to (one per build), as in auth.ts. */
const APP_SCHEMES = ["tinkroo:", "tinkroo-preview:", "tinkroo-dev:", "exp:"];

/** This site's address, from the request, for links Stripe sends people back to. */
async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

/** An app address Stripe may return to, or null if it isn't one of ours. */
export function appReturnUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    return APP_SCHEMES.includes(new URL(url).protocol) ? url : null;
  } catch {
    return null;
  }
}

/**
 * A link to Stripe's hosted pages: `setup` to set up payouts or give Stripe
 * details it needs, `dashboard` to see payouts and bank details. From the
 * app, pass the app address to come back to; on the web, the Maker comes
 * back to setup (or Profile).
 */
export async function payoutsLink(
  kind: "setup" | "dashboard",
  options: { app?: string; from?: "profile" } = {},
): Promise<ActionResult<{ url: string }>> {
  const user = await signedInUser();
  const origin = await siteOrigin();
  const app = appReturnUrl(options.app);
  if (options.app && !app)
    return fail("invalid_input", "That return address isn't allowed.");
  const back = new URL("/api/payouts/back", origin);
  if (app) back.searchParams.set("to", app);
  else if (options.from) back.searchParams.set("from", options.from);
  // An expired web link makes a fresh one; the app asks again itself
  const refresh = app
    ? back
    : new URL(
        `/api/payouts/start?kind=${kind}${options.from ? `&from=${options.from}` : ""}`,
        origin,
      );
  try {
    const url = await createPayoutsLink(user, kind, {
      refreshUrl: refresh.toString(),
      returnUrl: back.toString(),
    });
    return { ok: true, data: { url } };
  } catch (error) {
    if (error instanceof PayoutsError)
      return fail("invalid_state", error.message);
    console.error("[payouts] couldn't make a Stripe link", error);
    return fail(
      "unavailable",
      "We couldn't reach our payments partner. Try again in a minute.",
    );
  }
}

/**
 * Reads the Maker's payout status from Stripe now, after they leave the
 * onboarding form. Webhooks keep it current otherwise.
 */
export async function refreshPayouts(): Promise<ActionResult> {
  const user = await signedInUser();
  const maker = await loadMaker(user.id);
  if (!maker?.stripeAccountId) return ok;
  try {
    await syncPayouts(maker.stripeAccountId);
  } catch (error) {
    console.error("[payouts] couldn't refresh status", error);
  }
  return ok;
}

export async function setEmailAlerts(on: boolean): Promise<ActionResult> {
  const user = await signedInUser();
  await ensureMaker(user.id);
  await postgres
    .update(makerProfiles)
    .set({ emailAlerts: on })
    .where(eq(makerProfiles.userId, user.id));
  return ok;
}

/** Why a build volume isn't valid, if it isn't. */
function buildVolumeError(mm: readonly number[]) {
  if (mm.length !== 3 || !mm.every((v) => Number.isInteger(v) && v > 0))
    return "Enter all three sizes in millimetres.";
  if (mm.some((v) => v > 1000))
    return "That's larger than most printers. Check the number is in millimetres.";
  return undefined;
}

const DISPLAY_NAME_MAX = 60;
const HOURS_MAX = 120;
/** Largest printer photo, after the app or browser shrinks it. */
const PHOTO_MAX_BYTES = 400 * 1024;
const MAX_PRINTERS = 20;

/**
 * Why a printer's photos can't be saved, if they can't. A photo already saved
 * on this printer is kept as it is when sent back unchanged.
 */
function printerPhotosError(
  photos: Partial<PrinterPhotos> | undefined,
  saved: PrinterPhotos | undefined,
) {
  if (!photos?.printer) return "Add a photo of your printer.";
  const keep = [saved?.printer, saved?.serial, saved?.print];
  for (const photo of [photos.printer, photos.serial, photos.print]) {
    if (!photo || keep.includes(photo)) continue;
    const match =
      /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(
        photo,
      );
    if (!match) return "Add photos as JPEG, PNG or WebP files.";
    const base64 = match[1];
    const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
    if ((base64.length * 3) / 4 - padding > PHOTO_MAX_BYTES)
      return "Each photo must be 400 KB or smaller. Try a smaller photo.";
  }
  return undefined;
}

/**
 * The profile step of the declaration form. Customers see only the display
 * name, years of experience and opening hours.
 */
export async function saveMakerProfile(
  input: MakerProfileInput,
): Promise<ActionResult> {
  const user = await signedInUser();
  const displayName = input.displayName?.trim() ?? "";
  if (!displayName)
    return fail(
      "invalid_input",
      "Enter the name customers will see, or your company name.",
    );
  if (displayName.length > DISPLAY_NAME_MAX)
    return fail(
      "invalid_input",
      `Keep the name under ${DISPLAY_NAME_MAX} characters.`,
    );
  if (input.kind !== "individual" && input.kind !== "business")
    return fail(
      "invalid_input",
      "Choose whether you're an individual or a registered business.",
    );
  const uen = input.uen?.replace(/\s/g, "").toUpperCase();
  if (
    input.kind === "business" &&
    !(uen && /^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{9,10}$/.test(uen))
  )
    return fail(
      "invalid_input",
      "Enter your business's UEN: 9 or 10 letters and numbers, like 201912345K.",
    );
  const years = input.yearsExperience;
  if (
    years !== undefined &&
    (!Number.isInteger(years) || years < 0 || years > 60)
  )
    return fail(
      "invalid_input",
      "Enter your years of experience as a whole number from 0 to 60.",
    );
  const hours = input.hours?.trim();
  if (hours && hours.length > HOURS_MAX)
    return fail(
      "invalid_input",
      `Keep your opening hours under ${HOURS_MAX} characters.`,
    );
  const phone = input.phone?.trim();
  if (
    phone &&
    !(
      /^\+?[\d\s-]+$/.test(phone) &&
      phone.replace(/\D/g, "").length >= 8 &&
      phone.replace(/\D/g, "").length <= 15
    )
  )
    return fail("invalid_input", "Enter a phone number, like 9123 4567.");
  await ensureMaker(user.id);
  await postgres
    .update(makerProfiles)
    .set({
      displayName,
      kind: input.kind,
      uen: input.kind === "business" ? uen : null,
      yearsExperience: years ?? null,
      hours: hours || null,
      phone: phone || null,
    })
    .where(eq(makerProfiles.userId, user.id));
  return ok;
}

/** Checks a printer from the form and tidies it into a row. */
function toPrinterRow(
  id: string,
  input: PrinterInput,
  saved?: PrinterRow,
): ActionResult<PrinterRow> {
  if (!PRINTER_BRANDS.includes(input.brand))
    return fail("invalid_input", "Choose your printer's brand.");
  const model = input.model?.trim() ?? "";
  if (!model || model.length > 60)
    return fail("invalid_input", "Enter your printer's model, like CORE One+.");
  const nickname = input.nickname?.trim();
  if (nickname && nickname.length > 40)
    return fail("invalid_input", "Keep the nickname under 40 characters.");
  if (!PRINTER_TECHNOLOGIES.includes(input.technology))
    return fail("invalid_input", "Choose how your printer prints.");
  const volumeError = buildVolumeError(input.buildVolumeMm ?? []);
  if (volumeError) return fail("invalid_input", volumeError);
  const nozzles =
    input.technology === "FDM" && input.nozzlesMm?.length
      ? [...new Set(input.nozzlesMm)].sort((a, b) => a - b)
      : undefined;
  if (
    nozzles?.some((mm) => !(NOZZLE_SIZES_MM as readonly number[]).includes(mm))
  )
    return fail("invalid_input", "Choose nozzle sizes from the list.");
  const multiColour = !!input.multiColour;
  if (
    multiColour &&
    input.colourSystem !== undefined &&
    !COLOUR_SYSTEMS.includes(input.colourSystem)
  )
    return fail("invalid_input", "Choose a colour system from the list.");
  if (
    multiColour &&
    input.maxColours !== undefined &&
    (!Number.isInteger(input.maxColours) ||
      input.maxColours < 2 ||
      input.maxColours > 16)
  )
    return fail(
      "invalid_input",
      "Enter how many colours it can print at once, from 2 to 16.",
    );
  const layers = input.layerHeightMm;
  if (
    layers &&
    !(
      layers.length === 2 &&
      layers.every((mm) => Number.isFinite(mm) && mm > 0 && mm <= 1) &&
      layers[0] <= layers[1]
    )
  )
    return fail(
      "invalid_input",
      "Enter layer heights in millimetres, smallest first, like 0.08 to 0.30.",
    );
  // SAVED_PHOTO keeps the photo saved in the same place
  const kept = (photo: string | undefined, savedPhoto: string | undefined) =>
    photo === SAVED_PHOTO ? savedPhoto : photo;
  const photos = {
    printer: kept(input.photos?.printer, saved?.photos?.printer) ?? "",
    serial: kept(input.photos?.serial, saved?.photos?.serial),
    print: kept(input.photos?.print, saved?.photos?.print),
  };
  const photoError = printerPhotosError(photos, saved?.photos);
  if (photoError) return fail("invalid_input", photoError);
  const [w, d, h] = input.buildVolumeMm;
  return {
    ok: true,
    data: {
      id,
      brand: input.brand,
      model,
      nickname: nickname || undefined,
      technology: input.technology,
      buildVolumeMm: [w, d, h],
      nozzlesMm: nozzles,
      multiColour,
      colourSystem: multiColour ? input.colourSystem : undefined,
      maxColours: multiColour ? input.maxColours : undefined,
      multiMaterial: input.multiMaterial,
      enclosed: input.enclosed,
      layerHeightMm: layers && [layers[0], layers[1]],
      photos: {
        printer: photos.printer,
        serial: photos.serial || undefined,
        print: photos.print || undefined,
      },
    },
  };
}

/** Adds one of the Maker's printers. Returns its id. */
export async function addPrinter(
  input: PrinterInput,
): Promise<ActionResult<{ id: string }>> {
  const user = await signedInUser();
  const owner = makerRow(user.id, await loadMaker(user.id));
  if (owner.printers.length >= MAX_PRINTERS)
    return fail("invalid_input", `You can add up to ${MAX_PRINTERS} printers.`);
  const result = toPrinterRow(crypto.randomUUID(), input);
  if (!result.ok) return result;
  const printer = result.data;
  printer.photos = await storePhotos(user.id, printer.id, printer.photos);
  await ensureMaker(user.id);
  await postgres.insert(makerPrinters).values({
    id: printer.id,
    makerUserId: user.id,
    ...printerColumns(printer),
  });
  return { ok: true, data: { id: printer.id } };
}

export async function updatePrinter(
  id: string,
  input: PrinterInput,
): Promise<ActionResult> {
  const user = await signedInUser();
  const owner = makerRow(user.id, await loadMaker(user.id));
  const saved = owner.printers.find((p) => p.id === id);
  if (!saved) return fail("not_found", "Printer not found.");
  const result = toPrinterRow(id, input, saved);
  if (!result.ok) return result;
  const printer = result.data;
  printer.photos = await storePhotos(user.id, id, printer.photos);
  await postgres
    .update(makerPrinters)
    .set(printerColumns(printer))
    .where(
      and(eq(makerPrinters.id, id), eq(makerPrinters.makerUserId, user.id)),
    );
  const kept = Object.values(printer.photos);
  await deletePhotos(
    Object.values(saved.photos).filter((key) => !kept.includes(key)),
  );
  return ok;
}

/** Removes a printer. The last one stays while new requests are on. */
export async function removePrinter(id: string): Promise<ActionResult> {
  const user = await signedInUser();
  const owner = makerRow(user.id, await loadMaker(user.id));
  const saved = owner.printers.find((p) => p.id === id);
  if (!saved) return fail("not_found", "Printer not found.");
  if (owner.printers.length === 1 && owner.acceptingJobs)
    return fail(
      "invalid_state",
      "You need at least one printer while you're taking requests. Add another printer first, or pause new requests.",
    );
  await postgres
    .delete(makerPrinters)
    .where(
      and(eq(makerPrinters.id, id), eq(makerPrinters.makerUserId, user.id)),
    );
  await deletePhotos(Object.values(saved.photos));
  return ok;
}

/** Colours in stock for one material; [] switches the material off. Spools stay unless given. */
export async function setMaterialStock(
  material: MaterialId,
  colourIds: string[],
  spools?: number,
): Promise<ActionResult> {
  const user = await signedInUser();
  await ensureMaker(user.id);
  return writeStock(user.id, material, colourIds, spools);
}

/** Saves one material's colours; spools stay as saved unless given. */
async function writeStock(
  userId: string,
  material: MaterialId,
  colourIds: string[],
  spools?: number,
): Promise<ActionResult> {
  if (!MATERIALS.some((m) => m.id === material))
    return fail("invalid_input", "Unknown material.");
  const ids = colourIds.filter((id) => COLOURS[id]);
  const count = spools === undefined ? undefined : Math.max(0, spools);
  await postgres
    .insert(makerStock)
    .values({
      makerUserId: userId,
      material,
      spools: count ?? 1,
      colourIds: ids,
    })
    .onConflictDoUpdate({
      target: [makerStock.makerUserId, makerStock.material],
      set: {
        colourIds: ids,
        ...(count === undefined ? {} : { spools: count }),
      },
    });
  return ok;
}

/** Onboarding: every material at once. Materials left out are switched off. */
export async function saveFilament(
  stock: { material: MaterialId; colourIds: string[]; spools?: number }[],
): Promise<ActionResult> {
  if (!stock.some((s) => s.colourIds.length > 0))
    return fail("invalid_input", "Choose at least one colour you have now.");
  if (stock.some((s) => !MATERIALS.some((m) => m.id === s.material)))
    return fail("invalid_input", "Unknown material.");
  const user = await signedInUser();
  const owner = makerRow(user.id, await loadMaker(user.id));
  await ensureMaker(user.id);
  for (const s of owner.stock)
    if (!stock.some((x) => x.material === s.material))
      await writeStock(user.id, s.material, []);
  for (const s of stock)
    await writeStock(user.id, s.material, s.colourIds, s.spools);
  return ok;
}

/** Pickup postal code (6 digits). The area defaults to the one for that code. Never a street or unit. */
export async function updatePickupLocation(input: {
  postalCode: string;
  area?: string;
}): Promise<ActionResult<{ area: string }>> {
  const postalCode = input.postalCode.trim();
  const fromCode = areaFor(postalCode);
  if (!/^\d{6}$/.test(postalCode))
    return fail("invalid_input", "Enter a 6-digit postal code.");
  const user = await signedInUser();
  const owner = makerRow(user.id, await loadMaker(user.id));
  // Unknown sector: keep the area the owner already has
  const area = input.area ?? fromCode ?? owner.area;
  if (!area || !AREAS.includes(area))
    return fail("invalid_input", "Choose an area from the list.");
  await ensureMaker(user.id);
  await postgres
    .update(makerProfiles)
    .set({ postalCode, area })
    .where(eq(makerProfiles.userId, user.id));
  return { ok: true, data: { area } };
}

/** The prices step. Every rate is required except bulk; per gram, every material in stock. */
export async function savePrices(prices: MakerPrices): Promise<ActionResult> {
  const user = await signedInUser();
  const owner = makerRow(user.id, await loadMaker(user.id));
  const rate = (cents: number) =>
    Number.isInteger(cents) && cents >= 0 && cents <= MAX_RATE_CENTS;
  if (
    ![
      prices.minOrderCents,
      prices.setupFeeCents,
      prices.longPrintPerHourCents,
      prices.multiColourPerModelCents,
    ].every(rate)
  )
    return fail("invalid_input", "Enter every price, from S$ 0 to S$ 1,000.");
  const stocked = owner.stock
    .filter((s) => s.colourIds.length > 0)
    .map((s) => s.material);
  const perGramCents: MakerPrices["perGramCents"] = {};
  for (const material of stocked) {
    const cents = prices.perGramCents[material];
    if (cents === undefined || !rate(cents) || cents === 0) {
      const name = MATERIALS.find((m) => m.id === material)?.name ?? material;
      return fail("invalid_input", `Enter your price per gram for ${name}.`);
    }
    perGramCents[material] = cents;
  }
  if (
    !Number.isInteger(prices.urgentPercent) ||
    prices.urgentPercent < 0 ||
    prices.urgentPercent > 200
  )
    return fail("invalid_input", "Enter an urgent extra from 0% to 200%.");
  const bulk = prices.bulk;
  if (
    bulk &&
    (!Number.isInteger(bulk.pieces) ||
      bulk.pieces < 2 ||
      bulk.pieces > 1000 ||
      !Number.isInteger(bulk.totalCents) ||
      bulk.totalCents <= 0 ||
      bulk.totalCents > MAX_TOTAL_CENTS)
  )
    return fail(
      "invalid_input",
      "For a bulk price, enter at least 2 pieces and a price.",
    );
  const saved: MakerPrices = {
    minOrderCents: prices.minOrderCents,
    setupFeeCents: prices.setupFeeCents,
    perGramCents,
    longPrintPerHourCents: prices.longPrintPerHourCents,
    multiColourPerModelCents: prices.multiColourPerModelCents,
    urgentPercent: prices.urgentPercent,
    bulk: bulk && { pieces: bulk.pieces, totalCents: bulk.totalCents },
  };
  await ensureMaker(user.id);
  await postgres
    .update(makerProfiles)
    .set({ prices: saved })
    .where(eq(makerProfiles.userId, user.id));
  return ok;
}
