/**
 * Domain types shared by every page. When the API lands, these should be
 * replaced by (or checked against) the types inferred from it.
 *
 * Rules these types encode (decided 10 Dec):
 * - A customer sends a whole cart as ONE request (header + lines) to up to 3
 *   owners (5 in later rounds). The first to accept gets it; the others are cleared.
 * - Owners accept, decline or release the whole order, never part of it.
 * - Before accepting, an owner sees specs plus the customer's area and distance
 *   only. The customer's first name + initial shows after accepting.
 * - Location is never a street or unit: owners have an area and a postal code.
 * - The collection code never reaches the owner's browser: the server compares it.
 */

export type MaterialId = "pla" | "petg" | "tpu";

export type Material = {
  id: MaterialId;
  name: string;
  tag: string;
  hint: string;
};

export type Colour = { id: string; name: string; hex: string };

/**
 * One status list everywhere: Requested, Accepted, Printing, Ready to collect,
 * Collected. A request can also be Expired; an accepted order can be Released
 * by its owner (back to the customer to choose again) or Cancelled by the customer.
 */
export type OrderStatus =
  | "requested"
  | "expired"
  | "released"
  | "accepted"
  | "printing"
  | "ready"
  | "collected"
  | "cancelled";

/** An order's status as its accepted (or former) owner sees it. */
export type JobStatus = Extract<
  OrderStatus,
  "accepted" | "printing" | "ready" | "collected" | "released" | "cancelled"
>;

/** How far the customer will travel to collect (customer /orders harness only). */
export type TravelRange = "area" | "km5" | "km10";

export type Person = { id: string; name: string; initials: string };

export type OwnerSummary = Person & {
  area: string;
  printer: string;
  printsDone: number;
};

/** An owner as a nearby customer sees them, before or while choosing them. */
export type Maker = OwnerSummary & {
  /** Distance between the customer and this owner. */
  distanceKm: number;
  /**
   * The owner's planning area anchor plus a fixed offset, for a map circle.
   * Never their address.
   */
  areaCenter: { latitude: number; longitude: number };
};

/** An owner a request went to, as the customer sees them. */
export type Candidate = {
  maker: Maker;
  state: "waiting" | "declined" | "accepted" | "cleared" | "expired";
  /** The owner's reason, when they declined. */
  note?: string;
};

/** The customer's side of an order's chat, without the messages. */
export type OrderChatSummary = {
  state: ChatState;
  /** Owner messages the customer hasn't read. */
  unread: number;
  /** When the chat will be (or was) deleted (ISO). */
  deletesOn?: string;
};

/** An uploaded model file (customer /orders harness). */
export type ModelFile = {
  name: string;
  sizeBytes: number;
  /** Width × depth × height in millimetres. */
  dimensionsMm: [number, number, number];
};

/** One model in an order, with its own material, colour and quantity. */
export type OrderLine = {
  id: string;
  /** Model name, e.g. "Hex wall shelf". */
  name: string;
  material: MaterialId;
  colour: Colour;
  quantity: number;
  /**
   * Width × depth × height in millimetres. Missing for models sent as a link:
   * the maker checks the size from the link before accepting.
   */
  sizeMm?: [number, number, number];
  /** Estimated filament (g) and print time (min) for one piece, when known. */
  gramsEach?: number;
  minutesEach?: number;
  /** Filament and print time for the whole line (× quantity), when known. */
  grams?: number;
  minutes?: number;
  /** Link to the model page (Printables, MakerWorld or Thingiverse). */
  sourceUrl?: string;
  /** Number of model files (STL/3MF) for this line. */
  fileCount: number;
  /** The customer's note about this model. */
  note?: string;
};

/** A print file, only unlocked for the accepted owner. */
export type JobFile = {
  name: string;
  sizeBytes: number;
  lineId: string;
  /** The line's model name. */
  modelName: string;
};

/** Totals across every line. */
export type OrderTotals = {
  models: number;
  pieces: number;
  /** Sum over the lines whose estimates are known; unset when none are. */
  grams?: number;
  minutes?: number;
  fileCount: number;
  /** Longest side of the largest model, in mm; unset when no line has a size. */
  largestMm?: number;
};

export type OrderEvent = { status: OrderStatus; at: string };

export type Release = { ownerName: string; reason: string; at: string };

/** An order as its customer sees it (temporary /orders harness). */
export type Order = OrderTotals & {
  id: string;
  title: string;
  lines: OrderLine[];
  /**
   * The first line's model, material, colour and quantity, for the single-model
   * harness pages. Size and estimates are unset when it was sent as a link.
   */
  file: Omit<ModelFile, "dimensionsMm"> & {
    dimensionsMm?: ModelFile["dimensionsMm"];
  };
  material: MaterialId;
  colour: Colour;
  quantity: number;
  notes?: string;
  gramsEach?: number;
  minutesEach?: number;
  pickupArea: string;
  travel: TravelRange;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
  owner?: OwnerSummary;
  /** Set by the owner when accepting (ISO date). */
  expectedReadyOn?: string;
  /** The maker's total, from acceptance on. */
  quote?: Quote;
  /** From acceptance on: the owner's postal code; the window once Ready. */
  pickup?: { postalCode: string; window?: string };
  /** Shown to the customer from acceptance on; the owner types it in at handover. */
  collectionCode?: string;
  /** When the owner confirmed handover; the customer then confirms collection. */
  handedOverAt?: string;
  /** Last time an owner released this order. */
  release?: Release;
  /** Request round, starting at 1. Goes up each time the customer chooses again. */
  round: number;
  /** Owners the current round went to. */
  candidates: Candidate[];
  /**
   * Owners asked or released in earlier rounds, including a round that just
   * ended. They can't be asked again.
   */
  askedBefore: Maker[];
  sentAt?: string;
  expiresAt?: string;
  acceptedAt?: string;
  printingAt?: string;
  readyAt?: string;
  collectedAt?: string;
  cancelledAt?: string;
  /** The chat with the current owner, or the last one who released it. */
  chat?: OrderChatSummary;
};

/** A day the owner can say an order will be ready, when accepting. */
export type ReadyOnOption = {
  /** YYYY-MM-DD, Singapore time. */
  isoDate: string;
  label: "Tomorrow" | "In 2 days" | "In 3 days";
  /** Suggested from the total print time. */
  suggested: boolean;
};

/** Whether this owner's printer and stock suit a line. */
export type LineCheck = { fits: boolean; inStock: boolean };

/**
 * A request as one candidate owner sees it, before accepting: specs, the
 * customer's area and distance. Never the customer's name, never files.
 */
export type Request = OrderTotals & {
  id: string;
  title: string;
  lines: (OrderLine & { check: LineCheck })[];
  /**
   * open: waiting for this owner. cleared: another owner accepted first (or
   * the customer cancelled). declined: this owner declined (undo is allowed
   * while the request is open). expired: no one accepted in 24 h.
   * accepted: this owner accepted it; open /owner/jobs/[id] instead.
   */
  state: "open" | "cleared" | "declined" | "expired" | "accepted";
  /** Why it was cleared, when state is "cleared". */
  clearedBy?: "other_owner" | "customer_cancelled";
  customerArea: string;
  /** Distance between the customer and this owner. */
  distanceKm: number;
  /** "Sent to you and N others". */
  otherOwners: number;
  /** Other owners still waiting when it was accepted, whose copies were cleared. */
  clearedOwners: number;
  sentAt: string;
  expiresAt: string;
};

/** One of the owner's four steps: Accepted, Printing, Ready, Handed over. */
export type JobStep = {
  key: "accepted" | "printing" | "ready" | "handed_over";
  label: "Accepted" | "Printing" | "Ready" | "Handed over";
  /** When the step was reached (ISO), if it was. */
  at?: string;
  state: "done" | "current" | "todo";
};

/**
 * An order as its accepted owner sees it. Includes the customer's first name
 * and initial. NEVER includes the collection code.
 */
export type Job = OrderTotals & {
  id: string;
  title: string;
  status: JobStatus;
  lines: OrderLine[];
  files: JobFile[];
  /** Lines the owner has ticked as printed. */
  printedLineIds: string[];
  customer: Person & {
    /** "Ru Chern"; `name` is first name + initial, e.g. "Ru Chern C." */
    firstName: string;
    area: string;
    distanceKm: number;
    ordersCount: number;
  };
  acceptedAt: string;
  /** The date the owner said it will be ready (ISO date, YYYY-MM-DD). */
  readyOn: string;
  /** The total this owner gave when accepting. Unset on jobs from before pricing. */
  quote?: Quote;
  printingAt?: string;
  readyAt?: string;
  /** Chosen when marking ready. */
  pickupWindow?: string;
  /** Set when the owner entered the right code. */
  handedOverAt?: string;
  /** Set when the customer confirmed collection. */
  collectedAt?: string;
  /** This owner's own release, when status is "released". */
  release?: { reason: string; at: string };
  /** When the customer cancelled, when status is "cancelled". */
  cancelledAt?: string;
  steps: JobStep[];
  /** Customer messages this owner hasn't read. */
  unread: number;
  chatState: ChatState;
  /** When the chat is deleted (ISO). Unset while a dispute holds it, or before the order ends. */
  chatDeletesOn?: string;
};

/** My jobs, grouped. Empty groups are left out. */
export type JobGroup = {
  key: "ready" | "printing" | "accepted" | "collected" | "closed";
  title: string;
  jobs: Job[];
};

/**
 * open: customer and owner can message. ending: the order was handed over and
 * collected, messages still allowed until deletion. read_only: released or
 * cancelled. deleted: messages are gone.
 */
export type ChatState = "open" | "ending" | "read_only" | "deleted";

export type ChatMessage = {
  id: string;
  /** Relative to the viewer. */
  kind: "system" | "mine" | "theirs";
  text?: string;
  /** Mock photo key, e.g. "bed" or "hand". */
  photo?: string;
  at: string;
};

/** The customer's chat with the order's maker. */
export type OrderChat = {
  orderId: string;
  state: ChatState;
  messages: ChatMessage[];
  /** The first maker message the customer hadn't read before opening the chat. */
  firstUnreadId?: string;
  /** When the chat will be (or was) deleted (ISO). */
  deletesOn?: string;
};

export type JobChat = {
  jobId: string;
  state: ChatState;
  messages: ChatMessage[];
  /** The first message this owner hadn't read before opening the chat. */
  firstUnreadId?: string;
  /** When the chat will be (or was) deleted (ISO). Unset while held by a dispute. */
  deletesOn?: string;
  /** An open dispute keeps the chat until it's resolved. */
  disputeOpen: boolean;
  customer: Person & { firstName: string };
};

export type StockMaterial = {
  material: MaterialId;
  spools: number;
  colours: Colour[];
};

/**
 * A maker's rates, in Singapore cents. A guide for the one total they give when
 * accepting; customers never see these, only that total.
 */
export type MakerPrices = {
  minOrderCents: number;
  /** Added once per order. */
  setupFeeCents: number;
  /** Per gram, for each material the maker has priced. */
  perGramCents: Partial<Record<MaterialId, number>>;
  /** For prints over 10 hours, charged for every hour of the print. */
  longPrintPerHourCents: number;
  /** For each model printed in 2 or more colours. */
  multiColourPerModelCents: number;
  /** Extra for orders needed sooner than the maker's usual time. */
  urgentPercent: number;
  /** Optional lump-sum price for this many copies of one model. */
  bulk?: { pieces: number; totalCents: number };
};

/** The maker's total for an order, given when accepting. */
export type Quote = {
  totalCents: number;
  /** What the price includes, for the customer. */
  note?: string;
};

export type OwnerProfile = OwnerSummary & {
  acceptingJobs: boolean;
  /** New-request emails. Browser notifications are set per browser. */
  emailAlerts: boolean;
  /** The postal code on this person's customer profile, offered for pickup. */
  savedPostalCode: string;
  /** Shown to a customer only after the owner accepts their request. */
  postalCode: string;
  /** Width × depth × height in millimetres. */
  buildVolumeMm: [number, number, number];
  stock: StockMaterial[];
  /** Unset until the prices step is saved. */
  prices?: MakerPrices;
};

/** A printer model offered in setup. */
export type PrinterModel = {
  name: string;
  /** Width × depth × height in millimetres. */
  buildVolumeMm: [number, number, number];
};

/** Owner setup at /owner/onboarding: printer, filament, pickup, then live. */
export type OwnerOnboarding = {
  printer: boolean;
  filament: boolean;
  pickup: boolean;
  prices: boolean;
  /** 0–4. */
  doneCount: number;
  /** All four steps done, so Accept new requests can be turned on. */
  canGoLive: boolean;
  acceptingJobs: boolean;
};

/** Counts for the owner navigation. */
export type OwnerNavCounts = {
  /** Open requests waiting for this owner. */
  requests: number;
  /** Jobs accepted, printing or ready. */
  activeJobs: number;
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

/** One model in a request sent from the app's cart. */
export type NewRequestLine = {
  name: string;
  material: MaterialId;
  colourId: string;
  quantity: number;
  /** Width × depth × height in millimetres. Missing for models sent as a link. */
  sizeMm?: [number, number, number];
  /** Missing when unknown (models sent as a link). */
  gramsEach?: number;
  minutesEach?: number;
  fileCount: number;
  /** Link to the model page (Printables, MakerWorld or Thingiverse). */
  sourceUrl?: string;
  note?: string;
};

/** Owners near the customer, split by whether they can print every line. */
export type NearbyMakers = {
  /** Nearest first. */
  eligible: Maker[];
  ineligible: { maker: Maker; reason: string }[];
};

/** Machine-readable reasons a mutation failed, for UI that reacts to a specific case. */
export type ActionErrorCode =
  | "not_found"
  | "invalid_state"
  | "taken"
  | "already_yours"
  | "own_order"
  | "expired"
  | "cancelled"
  | "no_stock"
  | "paused"
  | "wrong_code"
  | "read_only"
  | "invalid_input";

/** Mutations return a result instead of throwing, so forms can show the message. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: ActionErrorCode };
