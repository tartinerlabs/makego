export type Material = "PLA" | "PETG";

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
  name: string;
  material: Material;
  colour: string;
  hex: string;
  size: string;
  qty: number;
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
  timeline: { label: string; date?: string }[];
  unread?: number;
  summary: string;
};
