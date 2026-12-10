export type Material = "PLA" | "PETG" | "TPU";

export type Colour = {
  id: string;
  name: string;
  hex: string;
};

/** A model the customer shared into the app or uploaded. */
export type SavedModel = {
  id: string;
  name: string;
  source: string;
  parts: number;
  size: string;
  hex: string;
  fit: { ok: boolean; message: string };
  isNew?: boolean;
  /** Rough filament (g) and print time (min) for one set, used for estimates. */
  grams: number;
  minutes: number;
};

export type CartLine = {
  modelId: string;
  material: Material;
  colourId: string;
  qty: number;
  note?: string;
};

export type Owner = {
  id: string;
  name: string;
  initials: string;
  area: string;
  distance: string;
  printer: string;
  prints: number;
};

export type OrderStatus =
  | "requested"
  | "expired"
  | "released"
  | "accepted"
  | "printing"
  | "ready"
  | "collected";

export type OrderLine = {
  /** The saved model this line was ordered from, so it can be re-added to the cart. */
  modelId?: string;
  name: string;
  material: Material;
  colour: string;
  hex: string;
  size: string;
  qty: number;
};

export type ChatMessage = {
  id: string;
  /** "divider" marks where unread messages start (text like "3 new"). */
  kind: "system" | "mine" | "theirs" | "divider";
  text?: string;
  time?: string;
  /** Mock photo key (for example "bed" or "hand"). */
  photo?: string;
};

export type OrderChat = {
  messages: ChatMessage[];
  /** "ending" after collection, until the chat is deleted. */
  state: "open" | "ending" | "deleted";
  deletesOn?: string;
  daysLeft?: number;
  deletedOn?: string;
};

export type Order = {
  id: string;
  code: string;
  title: string;
  status: OrderStatus;
  lines: OrderLine[];
  grams: number;
  minutes: number;
  /** Owners the request went to, while it is still a request. */
  candidates?: {
    ownerId: string;
    state: "waiting" | "declined";
    note?: string;
  }[];
  sentAt?: string;
  expiresIn?: string;
  expiresAt?: string;
  owner?: Owner & { postalCode: string };
  pickup?: { window: string; collectionCode: string };
  releasedBy?: string;
  releaseReason?: string;
  releasedAt?: string;
  expiredAt?: string;
  /** Request round, starting at 1. Goes up each time owners are chosen again. */
  round?: number;
  /** Owner ids asked in earlier rounds, hidden when choosing owners again. */
  askedBefore?: string[];
  /** Nearby owners who can't print every line of this order, with the reason. */
  ineligible?: { ownerId: string; reason: string }[];
  /** Most owners the customer can choose when choosing again. */
  maxOwners?: number;
  collectedAt?: string;
  chat?: OrderChat;
  timeline: { label: string; date?: string }[];
  unread?: number;
  summary: string;
};
