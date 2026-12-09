/**
 * Domain types shared by every page. When the Hono API lands, these should be
 * replaced by (or checked against) the types inferred from its `AppType`.
 */

export type MaterialId = "pla" | "petg" | "tpu";

export type Material = {
  id: MaterialId;
  name: string;
  tag: string;
  hint: string;
};

export type Colour = { id: string; name: string; hex: string };

/** One status list everywhere: Waiting, Claimed, Printing, Ready to collect, Collected. */
export type OrderStatus =
  | "waiting"
  | "claimed"
  | "printing"
  | "ready"
  | "collected"
  | "cancelled";

/** How far the customer will travel to collect. */
export type TravelRange = "area" | "km5" | "km10";

export type Person = { id: string; name: string; initials: string };

export type OwnerSummary = Person & {
  area: string;
  printer: string;
  printsDone: number;
};

export type ModelFile = {
  name: string;
  sizeBytes: number;
  /** Width × depth × height in millimetres. */
  dimensionsMm: [number, number, number];
};

export type OrderEvent = { status: OrderStatus; at: string };

export type Release = { ownerName: string; reason: string; at: string };

/** An order as its customer sees it. */
export type Order = {
  id: string;
  title: string;
  file: ModelFile;
  material: MaterialId;
  colour: Colour;
  quantity: number;
  notes?: string;
  /** Estimated filament and print time for one piece. */
  gramsEach: number;
  minutesEach: number;
  pickupArea: string;
  travel: TravelRange;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
  owner?: OwnerSummary;
  /** Set by the owner when claiming (ISO date). */
  expectedReadyOn?: string;
  /** Only present while the order is Ready to collect. */
  pickup?: { address: string; window: string };
  /** Shown to the customer while Ready; the owner types it in at handover. */
  collectionCode?: string;
  /** Last time an owner released this order back to the board. */
  release?: Release;
};

/** An order as a printer owner sees it, on the board or in My jobs. */
export type Job = Omit<
  Order,
  "owner" | "pickup" | "collectionCode" | "pickupArea" | "release"
> & {
  customer: Person & { ordersCount: number };
  /** Distance band from the owner's area, for the board. */
  pickupArea: string;
  /** Why the owner can't print it with current stock, if so. */
  stockMismatch?: string;
  /** The window the owner chose when marking it ready. */
  pickupWindow?: string;
};

export type StockMaterial = {
  material: MaterialId;
  spools: number;
  colours: Colour[];
};

export type OwnerProfile = OwnerSummary & {
  acceptingJobs: boolean;
  /** Private until a job is ready to collect. */
  address: string;
  buildVolumeMm: [number, number, number];
  stock: StockMaterial[];
};

/** What a new order can be made in, given owners near the customer. */
export type OrderOptions = {
  materials: Material[];
  colours: Colour[];
  areas: string[];
  /** Owners who could print it, per travel range. */
  ownersInRange: Record<TravelRange, number>;
};

export type NewOrderInput = {
  title: string;
  file: ModelFile;
  material: MaterialId;
  colourId: string;
  quantity: number;
  notes?: string;
  pickupArea: string;
  travel: TravelRange;
};

/** Machine-readable reasons a mutation failed, for UI that reacts to a specific case. */
export type ActionErrorCode =
  | "not_found"
  | "invalid_state"
  | "taken"
  | "already_yours"
  | "cancelled"
  | "no_stock"
  | "paused"
  | "wrong_code"
  | "invalid_input";

/** Mutations return a result instead of throwing, so forms can show the message. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: ActionErrorCode };
