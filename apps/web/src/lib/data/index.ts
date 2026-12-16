/**
 * The only module pages read data through.
 *
 * Today every function answers from the in-memory mock store. To connect the API,
 * keep these signatures and swap each body; pages, components and actions should
 * not need to change.
 *
 * Each read awaits `connection()` because real data is per-request: pages must
 * already wrap these reads in <Suspense>, exactly as they will with the API.
 */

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
  MaterialId,
  NearbyMakers,
  NewOrderInput,
  NewRequestLine,
  Order,
  OrderChat,
  OrderChatSummary,
  OrderLine,
  OrderOptions,
  OrderStatus,
  OrderTotals,
  OwnerNavCounts,
  OwnerOnboarding,
  OwnerProfile,
  OwnerSummary,
  PrinterModel,
  Quote,
  ReadyOnOption,
  Request,
  TravelRange,
} from "./types";

export type * from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Chats are deleted this long after handover + collection, or after release/cancel. */
const CHAT_KEEP_MS = 7 * DAY_MS;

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

function ownerSummary(userId: string): OwnerSummary {
  const u = userRow(userId);
  const o = ownerRow(userId);
  return {
    id: u.id,
    name: displayName(u),
    initials: u.initials,
    area: o.area ?? u.area,
    printer: o.printer ?? "",
    printsDone: o.printsDone,
  };
}

function maker(userId: string, distanceKm: number): Maker {
  return {
    ...ownerSummary(userId),
    distanceKm,
    areaCenter: ownerRow(userId).areaCenter ?? { latitude: 0, longitude: 0 },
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
 * Fits in any orientation, and the material + colour is in stock. A model sent
 * as a link has no size: it counts as fitting and the maker checks the link.
 */
function lineCheck(line: LineRow, owner: OwnerRow): LineCheck {
  const size = [...(line.sizeMm ?? [])].sort((a, b) => a - b);
  const volume = [...(owner.buildVolumeMm ?? [0, 0, 0])].sort((a, b) => a - b);
  const stock = owner.stock.find((s) => s.material === line.material);
  return {
    fits: size.every((mm, i) => mm <= volume[i]),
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
    ownersInRange: { area: 1, km5: 3, km10: 7 },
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

/** Sends a message to the order's maker. */
export async function sendOrderMessage(
  id: string,
  text: string,
): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  const chat = customerChatRow(row);
  const { state } = customerChatInfo(row, chat);
  if (!chat || state === "read_only" || state === "deleted")
    return fail("read_only", "Messages are closed for this order.");
  if (!text.trim()) return fail("invalid_input", "Write a message.");
  const at = nowIso();
  chat.messages.push({
    id: `m${chat.messages.length + 1}`,
    authorId: CURRENT_CUSTOMER_ID,
    text: text.trim(),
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

export async function getOwnerProfile(): Promise<OwnerProfile> {
  await connection();
  const o = ownerRow(CURRENT_OWNER_ID);
  return {
    ...ownerSummary(o.userId),
    acceptingJobs: o.acceptingJobs,
    emailAlerts: o.emailAlerts,
    postalCode: o.postalCode ?? "",
    savedPostalCode: userRow(o.userId).postalCode,
    buildVolumeMm: o.buildVolumeMm ?? [0, 0, 0],
    stock: o.stock.map((s) => ({
      material: s.material,
      spools: s.spools,
      colours: s.colourIds.map((id) => COLOURS[id]),
    })),
    prices: o.prices && structuredClone(o.prices),
  };
}

function onboarding(o: OwnerRow): OwnerOnboarding {
  const printer = !!o.printer && !!o.buildVolumeMm;
  const filament = o.stock.some((s) => s.colourIds.length > 0);
  const pickup = !!o.postalCode && !!o.area;
  const prices = !!o.prices;
  const doneCount = [printer, filament, pickup, prices].filter(Boolean).length;
  return {
    printer,
    filament,
    pickup,
    prices,
    doneCount,
    canGoLive: doneCount === 4,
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
  return onboarding(ownerRow(CURRENT_OWNER_ID));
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
  `MG-${Math.max(...db.orders.map((o) => Number(o.id.slice(3)))) + 1}`;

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
        o.printer &&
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
    return fail("invalid_input", `Choose 1 to ${MAX_MAKERS_FIRST} makers.`);
  const lines = input.lines.map(toLineRow);
  const { eligible } = nearbyMakers(lines, []);
  if (ownerIds.some((id) => !eligible.some((m) => m.id === id)))
    return fail(
      "invalid_input",
      "One of those makers can't print this order. Choose again.",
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
    return fail("invalid_state", "This order is already with a maker.");
  const chosen = [...new Set(ownerIds)];
  if (chosen.length === 0 || chosen.length > MAX_MAKERS_AGAIN)
    return fail("invalid_input", `Choose 1 to ${MAX_MAKERS_AGAIN} makers.`);
  const asked = alreadyAsked(row);
  const { eligible } = nearbyMakers(row.lines, asked);
  if (chosen.some((ownerId) => !eligible.some((m) => m.id === ownerId)))
    return fail(
      "invalid_input",
      "One of those makers can't print this order. Choose again.",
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

export async function createOrder(
  input: NewOrderInput,
): Promise<ActionResult<{ id: string }>> {
  if (!Object.hasOwn(COLOURS, input.colourId))
    return fail("invalid_input", "Pick one of the colours on offer.");
  const at = nowIso();
  const id = nextOrderId();
  const row: OrderRow = {
    id,
    customerId: CURRENT_CUSTOMER_ID,
    title: input.title,
    lines: [
      {
        id: "l1",
        name: input.title,
        material: input.material,
        colourId: input.colourId,
        quantity: input.quantity,
        sizeMm: input.file.dimensionsMm,
        gramsEach: 46,
        minutesEach: 200,
        files: [{ name: input.file.name, sizeBytes: input.file.sizeBytes }],
        note: input.notes,
      },
    ],
    pickupArea: input.pickupArea,
    travel: input.travel,
    status: "requested",
    createdAt: at,
    updatedAt: at,
    events: [{ status: "requested", at }],
    round: 1,
    candidates: [],
    askedBefore: [],
    sentAt: at,
    expiresAt: new Date(Date.parse(at) + DAY_MS).toISOString(),
    printedLineIds: [],
    releases: [],
  };
  // Up to 3 nearest owners who can print every line, never the customer themself
  row.candidates = db.owners
    .filter(
      (o) =>
        o.acceptingJobs &&
        o.userId !== CURRENT_CUSTOMER_ID &&
        !cantPrint(row, o),
    )
    .map((o) => ({
      ownerId: o.userId,
      state: "waiting" as const,
      distanceKm: DISTANCE_KM[o.userId] ?? 5,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 3);
  db.orders.push(row);
  return { ok: true, data: { id } };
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

export async function changeTravel(
  id: string,
  travel: TravelRange,
): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (row.status !== "requested")
    return fail("invalid_state", "This order has already been accepted.");
  row.travel = travel;
  row.updatedAt = nowIso();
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
  const owner = ownerRow(CURRENT_OWNER_ID);
  if (on && !onboarding(owner).canGoLive)
    return fail(
      "invalid_state",
      "Finish your printer, filament, pickup area and prices first.",
    );
  owner.acceptingJobs = on;
  return ok;
}

export async function setEmailAlerts(on: boolean): Promise<ActionResult> {
  ownerRow(CURRENT_OWNER_ID).emailAlerts = on;
  return ok;
}

export async function savePrinter(
  printer: string,
  buildVolumeMm: [number, number, number],
): Promise<ActionResult> {
  if (!printer.trim())
    return fail(
      "invalid_input",
      "Choose your printer, or enter its build volume.",
    );
  if (!buildVolumeMm.every((mm) => Number.isInteger(mm) && mm > 0))
    return fail("invalid_input", "Enter all three sizes in millimetres.");
  if (buildVolumeMm.some((mm) => mm > 1000))
    return fail(
      "invalid_input",
      "That's larger than most printers. Check the number is in millimetres.",
    );
  const owner = ownerRow(CURRENT_OWNER_ID);
  owner.printer = printer.trim();
  owner.buildVolumeMm = buildVolumeMm;
  return ok;
}

/** Colours in stock for one material; [] switches the material off. Spools stay unless given. */
export async function setMaterialStock(
  material: MaterialId,
  colourIds: string[],
  spools?: number,
): Promise<ActionResult> {
  if (!MATERIALS.some((m) => m.id === material))
    return fail("invalid_input", "Unknown material.");
  const owner = ownerRow(CURRENT_OWNER_ID);
  const ids = colourIds.filter((id) => COLOURS[id]);
  const existing = owner.stock.find((s) => s.material === material);
  if (existing) {
    existing.colourIds = ids;
    if (spools !== undefined) existing.spools = Math.max(0, spools);
  } else owner.stock.push({ material, spools: spools ?? 1, colourIds: ids });
  return ok;
}

/** Onboarding: every material at once. Materials left out are switched off. */
export async function saveFilament(
  stock: { material: MaterialId; colourIds: string[]; spools?: number }[],
): Promise<ActionResult> {
  if (!stock.some((s) => s.colourIds.length > 0))
    return fail("invalid_input", "Choose at least one colour you have now.");
  const owner = ownerRow(CURRENT_OWNER_ID);
  for (const s of owner.stock)
    if (!stock.some((x) => x.material === s.material)) s.colourIds = [];
  for (const s of stock) {
    const r = await setMaterialStock(s.material, s.colourIds, s.spools);
    if (!r.ok) return r;
  }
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
  const owner = ownerRow(CURRENT_OWNER_ID);
  // Unknown sector: keep the area the owner already has
  const area = input.area ?? fromCode ?? owner.area;
  if (!area || !AREAS.includes(area))
    return fail("invalid_input", "Choose an area from the list.");
  owner.postalCode = postalCode;
  owner.area = area;
  return { ok: true, data: { area } };
}

/** The prices step. Every rate is required except bulk; per gram, every material in stock. */
export async function savePrices(prices: MakerPrices): Promise<ActionResult> {
  const owner = ownerRow(CURRENT_OWNER_ID);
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
  owner.prices = {
    minOrderCents: prices.minOrderCents,
    setupFeeCents: prices.setupFeeCents,
    perGramCents,
    longPrintPerHourCents: prices.longPrintPerHourCents,
    multiColourPerModelCents: prices.multiColourPerModelCents,
    urgentPercent: prices.urgentPercent,
    bulk: bulk && { pieces: bulk.pieces, totalCents: bulk.totalCents },
  };
  return ok;
}
