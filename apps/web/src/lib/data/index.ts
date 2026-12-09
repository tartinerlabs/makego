/**
 * The only module pages read data through.
 *
 * Today every function answers from the in-memory mock store. To connect the API,
 * keep these signatures and swap each body for a Hono RPC call (`hc<AppType>`);
 * pages, components and actions should not need to change.
 *
 * Each read awaits `connection()` because real data is per-request: pages must
 * already wrap these reads in <Suspense>, exactly as they will with the API.
 */

import { connection } from "next/server";
import {
  AREAS,
  COLOURS,
  CURRENT_CUSTOMER_ID,
  CURRENT_OWNER_ID,
  db,
  MATERIALS,
  type OrderRow,
  type OwnerRow,
} from "./mock-store";
import type {
  ActionErrorCode,
  ActionResult,
  Job,
  MaterialId,
  NewOrderInput,
  Order,
  OrderOptions,
  OrderStatus,
  OwnerProfile,
  OwnerSummary,
  Person,
  TravelRange,
} from "./types";

export type * from "./types";

// ---------- shaping rows for each viewer ----------

function person(userId: string): Person {
  const u = db.users.find((x) => x.id === userId);
  if (!u) throw new Error(`Unknown user ${userId}`);
  return { id: u.id, name: u.name, initials: u.initials };
}

function ownerRow(userId: string): OwnerRow {
  const o = db.owners.find((x) => x.userId === userId);
  if (!o) throw new Error(`Unknown owner ${userId}`);
  return o;
}

function ownerSummary(userId: string): OwnerSummary {
  const o = ownerRow(userId);
  return {
    ...person(userId),
    area: o.area,
    printer: o.printer,
    printsDone: o.printsDone,
  };
}

const shared = (row: OrderRow) => ({
  id: row.id,
  title: row.title,
  file: {
    name: row.fileName,
    sizeBytes: row.fileSizeBytes,
    dimensionsMm: row.dimensionsMm,
  },
  material: row.material,
  colour: COLOURS[row.colourId],
  quantity: row.quantity,
  notes: row.notes,
  gramsEach: row.gramsEach,
  minutesEach: row.minutesEach,
  pickupArea: row.pickupArea,
  travel: row.travel,
  status: row.status,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  events: row.events,
  expectedReadyOn: row.expectedReadyOn,
});

/** The customer's view. The owner's address is only included while Ready. */
function toOrder(row: OrderRow): Order {
  const ready = row.status === "ready" && row.ownerId;
  return {
    ...shared(row),
    release: row.release,
    owner: row.ownerId ? ownerSummary(row.ownerId) : undefined,
    pickup: ready
      ? {
          address: ownerRow(row.ownerId as string).address,
          window: row.pickupWindow ?? "",
        }
      : undefined,
    collectionCode: row.status === "ready" ? row.collectionCode : undefined,
  };
}

function stockMismatch(row: OrderRow, owner: OwnerRow) {
  const material = owner.stock.find((s) => s.material === row.material);
  const name = MATERIALS.find((m) => m.id === row.material)?.name;
  if (!material || material.colours.length === 0)
    return `You don't stock ${name}`;
  if (!material.colours.some((c) => c.id === row.colourId))
    return `You don't have ${COLOURS[row.colourId].name} ${name} in stock`;
  return undefined;
}

/** The owner's view. Never includes the collection code. */
function toJob(row: OrderRow, owner: OwnerRow): Job {
  const customer = person(row.customerId);
  return {
    ...shared(row),
    customer: {
      ...customer,
      ordersCount: db.orders.filter((o) => o.customerId === customer.id).length,
    },
    stockMismatch:
      row.status === "waiting" ? stockMismatch(row, owner) : undefined,
    pickupWindow: row.pickupWindow,
  };
}

const byUpdated = (a: { updatedAt: string }, b: { updatedAt: string }) =>
  b.updatedAt.localeCompare(a.updatedAt);

// ---------- reads: customer ----------

export async function getOrderOptions(): Promise<OrderOptions> {
  await connection();
  const colourIds = new Set(
    db.owners
      .filter((o) => o.acceptingJobs)
      .flatMap((o) => o.stock.flatMap((s) => s.colours.map((c) => c.id))),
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
  return db.orders
    .filter((o) => o.customerId === CURRENT_CUSTOMER_ID)
    .sort(byUpdated)
    .map(toOrder);
}

export async function getMyOrder(id: string): Promise<Order | null> {
  await connection();
  const row = db.orders.find(
    (o) => o.id === id && o.customerId === CURRENT_CUSTOMER_ID,
  );
  return row ? toOrder(row) : null;
}

// ---------- reads: owner ----------

export async function listJobBoard(): Promise<Job[]> {
  await connection();
  const owner = ownerRow(CURRENT_OWNER_ID);
  return db.orders
    .filter((o) => o.status === "waiting")
    .sort(byUpdated)
    .map((o) => toJob(o, owner));
}

export async function listMyJobs(): Promise<Job[]> {
  await connection();
  const owner = ownerRow(CURRENT_OWNER_ID);
  return db.orders
    .filter((o) => o.ownerId === CURRENT_OWNER_ID)
    .sort(byUpdated)
    .map((o) => toJob(o, owner));
}

/** A job that is open on the board, or one this owner has claimed. */
export async function getJob(id: string): Promise<Job | null> {
  await connection();
  const owner = ownerRow(CURRENT_OWNER_ID);
  const row = db.orders.find(
    (o) =>
      o.id === id && (o.status === "waiting" || o.ownerId === CURRENT_OWNER_ID),
  );
  return row ? toJob(row, owner) : null;
}

export async function getMyOwnerProfile(): Promise<OwnerProfile> {
  await connection();
  const o = ownerRow(CURRENT_OWNER_ID);
  return {
    ...ownerSummary(o.userId),
    acceptingJobs: o.acceptingJobs,
    address: o.address,
    buildVolumeMm: o.buildVolumeMm,
    stock: o.stock,
  };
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
  const day = 24 * 60 * 60 * 1000;
  return [1, 2, 3].map((n) => {
    const label = fmt.format(new Date(Date.now() + n * day));
    return `${label}, ${n === 2 ? "7–10 pm" : "6–9 pm"}`;
  });
}

// ---------- writes (called only from ./actions.ts) ----------

const nowIso = () => new Date().toISOString();

function setStatus(row: OrderRow, status: OrderStatus) {
  const at = nowIso();
  row.status = status;
  row.updatedAt = at;
  row.events.push({ status, at });
}

function myOrderRow(id: string) {
  return db.orders.find(
    (o) => o.id === id && o.customerId === CURRENT_CUSTOMER_ID,
  );
}

function myJobRow(id: string) {
  return db.orders.find((o) => o.id === id && o.ownerId === CURRENT_OWNER_ID);
}

const fail = (code: ActionErrorCode, error: string): ActionResult<never> => ({
  ok: false,
  code,
  error,
});

export async function createOrder(
  input: NewOrderInput,
): Promise<ActionResult<{ id: string }>> {
  const next = Math.max(...db.orders.map((o) => Number(o.id.slice(3)))) + 1;
  const at = nowIso();
  const id = `MG-${next}`;
  db.orders.push({
    id,
    customerId: CURRENT_CUSTOMER_ID,
    title: input.title,
    fileName: input.file.name,
    fileSizeBytes: input.file.sizeBytes,
    dimensionsMm: input.file.dimensionsMm,
    material: input.material,
    colourId: input.colourId,
    quantity: input.quantity,
    notes: input.notes,
    gramsEach: 46,
    minutesEach: 200,
    pickupArea: input.pickupArea,
    travel: input.travel,
    status: "waiting",
    createdAt: at,
    updatedAt: at,
    events: [{ status: "waiting", at }],
  });
  return { ok: true, data: { id } };
}

export async function cancelOrder(id: string): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (row.status !== "waiting")
    return fail(
      "invalid_state",
      "Only orders no one has claimed can be cancelled.",
    );
  setStatus(row, "cancelled");
  return { ok: true, data: undefined };
}

export async function changeTravel(
  id: string,
  travel: TravelRange,
): Promise<ActionResult> {
  const row = myOrderRow(id);
  if (!row) return fail("not_found", "Order not found.");
  if (row.status !== "waiting")
    return fail("invalid_state", "This order has already been claimed.");
  row.travel = travel;
  row.updatedAt = nowIso();
  return { ok: true, data: undefined };
}

export async function claimJob(
  id: string,
  readyOn: string,
): Promise<ActionResult> {
  const row = db.orders.find((o) => o.id === id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.ownerId === CURRENT_OWNER_ID)
    return fail("already_yours", "You've already claimed this job.");
  if (row.status === "cancelled")
    return fail("cancelled", "The customer cancelled this order.");
  if (row.status !== "waiting")
    return fail("taken", "Another owner just claimed this.");
  const owner = ownerRow(CURRENT_OWNER_ID);
  if (!owner.acceptingJobs)
    return fail("paused", "Turn on Accept new jobs in your profile first.");
  const mismatch = stockMismatch(row, owner);
  if (mismatch) return fail("no_stock", `${mismatch}.`);
  row.ownerId = CURRENT_OWNER_ID;
  row.expectedReadyOn = readyOn;
  row.release = undefined;
  setStatus(row, "claimed");
  return { ok: true, data: undefined };
}

export async function startPrinting(id: string): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "claimed")
    return fail("invalid_state", "This job isn't waiting to print.");
  setStatus(row, "printing");
  return { ok: true, data: undefined };
}

export async function markReady(
  id: string,
  window: string,
): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "printing" && row.status !== "claimed")
    return fail("invalid_state", "This job can't be marked ready.");
  row.pickupWindow = window;
  row.collectionCode = String(1000 + Math.floor(Math.random() * 9000));
  setStatus(row, "ready");
  return { ok: true, data: undefined };
}

export async function confirmHandover(
  id: string,
  code: string,
): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "ready")
    return fail("invalid_state", "This job isn't ready to collect.");
  if (code !== row.collectionCode)
    return fail(
      "wrong_code",
      "That code doesn't match. Ask the customer to read it again.",
    );
  setStatus(row, "collected");
  row.pickupWindow = undefined;
  ownerRow(CURRENT_OWNER_ID).printsDone += 1;
  return { ok: true, data: undefined };
}

export async function releaseJob(
  id: string,
  reason: string,
): Promise<ActionResult> {
  const row = myJobRow(id);
  if (!row) return fail("not_found", "Job not found.");
  if (row.status !== "claimed" && row.status !== "printing")
    return fail(
      "invalid_state",
      "Only jobs you haven't finished can be released.",
    );
  if (!reason.trim())
    return fail("invalid_input", "Tell the customer why you're releasing it.");
  row.release = {
    ownerName: person(CURRENT_OWNER_ID).name,
    reason: reason.trim(),
    at: nowIso(),
  };
  row.ownerId = undefined;
  row.expectedReadyOn = undefined;
  setStatus(row, "waiting");
  return { ok: true, data: undefined };
}

export async function setAcceptingJobs(on: boolean): Promise<ActionResult> {
  ownerRow(CURRENT_OWNER_ID).acceptingJobs = on;
  return { ok: true, data: undefined };
}

export async function setMaterialStock(
  material: MaterialId,
  colourIds: string[],
): Promise<ActionResult> {
  const owner = ownerRow(CURRENT_OWNER_ID);
  const colours = colourIds.map((id) => COLOURS[id]).filter(Boolean);
  const existing = owner.stock.find((s) => s.material === material);
  if (existing) existing.colours = colours;
  else owner.stock.push({ material, spools: 1, colours });
  return { ok: true, data: undefined };
}

export async function updatePickupLocation(
  area: string,
  address: string,
): Promise<ActionResult> {
  if (!AREAS.includes(area))
    return fail("invalid_input", "Choose an area from the list.");
  if (!address.trim()) return fail("invalid_input", "Enter your full address.");
  const owner = ownerRow(CURRENT_OWNER_ID);
  owner.area = area;
  owner.address = address.trim();
  return { ok: true, data: undefined };
}
