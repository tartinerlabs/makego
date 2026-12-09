/**
 * In-memory sample data, shaped like the rows the database will hold.
 * Delete this file once the data layer calls the API.
 *
 * Kept on globalThis so edits survive hot reloads in `next dev`. Changes are lost
 * when the server restarts, which is fine for mocks.
 */

import type {
  Colour,
  Material,
  MaterialId,
  OrderEvent,
  OrderStatus,
  Release,
  StockMaterial,
  TravelRange,
} from "./types";

export const MATERIALS: Material[] = [
  {
    id: "pla",
    name: "PLA",
    tag: "Most popular",
    hint: "Everyday parts and models. Rigid, matte finish.",
  },
  {
    id: "petg",
    name: "PETG",
    tag: "Tougher",
    hint: "Handles heat and outdoor use. Slight sheen.",
  },
  {
    id: "tpu",
    name: "TPU",
    tag: "Flexible",
    hint: "Rubbery and bendable, for grips, feet and cases.",
  },
];

export const COLOURS: Record<string, Colour> = {
  charcoal: { id: "charcoal", name: "Charcoal", hex: "#3a3d45" },
  white: { id: "white", name: "White", hex: "#f4f4f1" },
  grey: { id: "grey", name: "Grey", hex: "#9a9ea8" },
  red: { id: "red", name: "Signal red", hex: "#c8352b" },
  blue: { id: "blue", name: "Ocean blue", hex: "#2a6fb0" },
  sand: { id: "sand", name: "Sand", hex: "#d8c3a0" },
};

export const AREAS = [
  "Tampines",
  "Bedok",
  "Pasir Ris",
  "Jurong East",
  "Ang Mo Kio",
  "Toa Payoh",
  "Bishan",
  "Woodlands",
];

export type UserRow = { id: string; name: string; initials: string };

export type OwnerRow = {
  userId: string;
  area: string;
  address: string;
  printer: string;
  buildVolumeMm: [number, number, number];
  printsDone: number;
  acceptingJobs: boolean;
  stock: StockMaterial[];
};

export type OrderRow = {
  id: string;
  customerId: string;
  ownerId?: string;
  title: string;
  fileName: string;
  fileSizeBytes: number;
  dimensionsMm: [number, number, number];
  material: MaterialId;
  colourId: string;
  quantity: number;
  notes?: string;
  gramsEach: number;
  minutesEach: number;
  pickupArea: string;
  travel: TravelRange;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
  expectedReadyOn?: string;
  pickupWindow?: string;
  collectionCode?: string;
  release?: Release;
};

/** The signed-in people, until Better Auth provides a session. */
export const CURRENT_CUSTOMER_ID = "u_ryan";
export const CURRENT_OWNER_ID = "u_junhao";

const users: UserRow[] = [
  { id: "u_ryan", name: "Ryan C.", initials: "RC" },
  { id: "u_junhao", name: "Jun Hao", initials: "JH" },
  { id: "u_siti", name: "Siti", initials: "SN" },
  { id: "u_marcus", name: "Marcus", initials: "ML" },
  { id: "u_aisha", name: "Aisha", initials: "AR" },
  { id: "u_weiling", name: "Wei Ling", initials: "WL" },
  { id: "u_daniel", name: "Daniel", initials: "DT" },
];

const stock = (
  material: MaterialId,
  spools: number,
  colourIds: string[],
): StockMaterial => ({
  material,
  spools,
  colours: colourIds.map((id) => COLOURS[id]),
});

const owners: OwnerRow[] = [
  {
    userId: "u_junhao",
    area: "Tampines",
    address: "Blk 856 Tampines St 82, #07-214",
    printer: "Bambu Lab P1S",
    buildVolumeMm: [256, 256, 256],
    printsDone: 38,
    acceptingJobs: true,
    stock: [
      stock("pla", 3, ["white", "grey", "charcoal", "sand"]),
      stock("petg", 2, ["charcoal", "white"]),
      stock("tpu", 0, []),
    ],
  },
  {
    userId: "u_siti",
    area: "Bedok",
    address: "Blk 412 Bedok North Ave 2, #11-36",
    printer: "Prusa MK4",
    buildVolumeMm: [250, 210, 220],
    printsDone: 61,
    acceptingJobs: true,
    stock: [
      stock("pla", 4, ["white", "grey", "red", "blue"]),
      stock("petg", 2, ["white", "sand"]),
      stock("tpu", 1, ["charcoal"]),
    ],
  },
  {
    userId: "u_marcus",
    area: "Jurong East",
    address: "Blk 231 Jurong East St 21, #04-118",
    printer: "Bambu Lab A1",
    buildVolumeMm: [256, 256, 256],
    printsDone: 17,
    acceptingJobs: true,
    stock: [stock("pla", 2, ["grey", "charcoal"]), stock("petg", 0, [])],
  },
];

const ev = (status: OrderStatus, at: string): OrderEvent => ({ status, at });

const orders: OrderRow[] = [
  {
    id: "MG-1047",
    customerId: "u_ryan",
    title: "Cable clips, set of 6",
    fileName: "cable-clip-6x.3mf",
    fileSizeBytes: 640_000,
    dimensionsMm: [24, 18, 12],
    material: "pla",
    colourId: "white",
    quantity: 1,
    gramsEach: 18,
    minutesEach: 80,
    pickupArea: "Tampines",
    travel: "area",
    status: "waiting",
    createdAt: "2026-12-08T07:10:00+08:00",
    updatedAt: "2026-12-08T07:10:00+08:00",
    events: [ev("waiting", "2026-12-08T07:10:00+08:00")],
  },
  {
    id: "MG-1044",
    customerId: "u_ryan",
    title: "Monitor riser feet",
    fileName: "riser-foot.stl",
    fileSizeBytes: 1_100_000,
    dimensionsMm: [60, 60, 40],
    material: "pla",
    colourId: "charcoal",
    quantity: 4,
    gramsEach: 34,
    minutesEach: 110,
    pickupArea: "Tampines",
    travel: "km5",
    status: "waiting",
    createdAt: "2026-12-06T20:45:00+08:00",
    updatedAt: "2026-12-09T08:20:00+08:00",
    events: [
      ev("waiting", "2026-12-06T20:45:00+08:00"),
      ev("claimed", "2026-12-07T09:30:00+08:00"),
      ev("waiting", "2026-12-09T08:20:00+08:00"),
    ],
    release: {
      ownerName: "Marcus",
      reason:
        "My printer's nozzle clogged and the replacement won't arrive until next week. Sorry for the delay.",
      at: "2026-12-09T08:20:00+08:00",
    },
  },
  {
    id: "MG-1042",
    customerId: "u_ryan",
    ownerId: "u_junhao",
    title: "Phone stand",
    fileName: "phone-stand-v2.stl",
    fileSizeBytes: 2_400_000,
    dimensionsMm: [82, 64, 96],
    material: "petg",
    colourId: "charcoal",
    quantity: 2,
    notes:
      "Needs to hold an iPhone 15 Pro Max in a case. Smooth side facing up, please.",
    gramsEach: 46,
    minutesEach: 200,
    pickupArea: "Tampines",
    travel: "km5",
    status: "printing",
    createdAt: "2026-12-07T10:14:00+08:00",
    updatedAt: "2026-12-08T09:30:00+08:00",
    events: [
      ev("waiting", "2026-12-07T10:14:00+08:00"),
      ev("claimed", "2026-12-07T13:02:00+08:00"),
      ev("printing", "2026-12-08T09:30:00+08:00"),
    ],
    expectedReadyOn: "2026-12-09",
  },
  {
    id: "MG-1038",
    customerId: "u_ryan",
    ownerId: "u_siti",
    title: "Replacement fridge knob",
    fileName: "fridge-knob.stl",
    fileSizeBytes: 380_000,
    dimensionsMm: [38, 38, 22],
    material: "petg",
    colourId: "white",
    quantity: 1,
    gramsEach: 12,
    minutesEach: 55,
    pickupArea: "Bedok",
    travel: "km10",
    status: "ready",
    createdAt: "2026-12-05T18:20:00+08:00",
    updatedAt: "2026-12-08T16:05:00+08:00",
    events: [
      ev("waiting", "2026-12-05T18:20:00+08:00"),
      ev("claimed", "2026-12-06T08:40:00+08:00"),
      ev("printing", "2026-12-07T10:00:00+08:00"),
      ev("ready", "2026-12-08T16:05:00+08:00"),
    ],
    expectedReadyOn: "2026-12-08",
    pickupWindow: "Wed 10 Dec, 7–10 pm",
    collectionCode: "4821",
  },
  {
    id: "MG-1031",
    customerId: "u_ryan",
    ownerId: "u_junhao",
    title: "Under-desk headphone hook",
    fileName: "headphone-hook.stl",
    fileSizeBytes: 900_000,
    dimensionsMm: [70, 40, 110],
    material: "pla",
    colourId: "grey",
    quantity: 1,
    gramsEach: 38,
    minutesEach: 150,
    pickupArea: "Tampines",
    travel: "area",
    status: "collected",
    createdAt: "2026-11-29T21:00:00+08:00",
    updatedAt: "2026-12-02T19:40:00+08:00",
    events: [
      ev("waiting", "2026-11-29T21:00:00+08:00"),
      ev("claimed", "2026-11-30T09:10:00+08:00"),
      ev("printing", "2026-11-30T14:00:00+08:00"),
      ev("ready", "2026-12-01T20:15:00+08:00"),
      ev("collected", "2026-12-02T19:40:00+08:00"),
    ],
    expectedReadyOn: "2026-12-01",
  },
  {
    id: "MG-1024",
    customerId: "u_ryan",
    ownerId: "u_marcus",
    title: "Miniature knight, 32 mm",
    fileName: "knight-32mm.stl",
    fileSizeBytes: 5_200_000,
    dimensionsMm: [22, 22, 32],
    material: "pla",
    colourId: "grey",
    quantity: 3,
    gramsEach: 6,
    minutesEach: 75,
    pickupArea: "Jurong East",
    travel: "km10",
    status: "collected",
    createdAt: "2026-11-24T12:00:00+08:00",
    updatedAt: "2026-11-28T18:30:00+08:00",
    events: [
      ev("waiting", "2026-11-24T12:00:00+08:00"),
      ev("claimed", "2026-11-24T19:20:00+08:00"),
      ev("printing", "2026-11-25T10:00:00+08:00"),
      ev("ready", "2026-11-27T21:00:00+08:00"),
      ev("collected", "2026-11-28T18:30:00+08:00"),
    ],
    expectedReadyOn: "2026-11-27",
  },
  {
    id: "MG-1019",
    customerId: "u_ryan",
    ownerId: "u_siti",
    title: "Plant pot drip tray",
    fileName: "drip-tray-120.stl",
    fileSizeBytes: 750_000,
    dimensionsMm: [120, 120, 14],
    material: "petg",
    colourId: "sand",
    quantity: 2,
    gramsEach: 40,
    minutesEach: 140,
    pickupArea: "Bedok",
    travel: "km10",
    status: "collected",
    createdAt: "2026-11-17T09:00:00+08:00",
    updatedAt: "2026-11-21T19:00:00+08:00",
    events: [
      ev("waiting", "2026-11-17T09:00:00+08:00"),
      ev("claimed", "2026-11-17T15:00:00+08:00"),
      ev("printing", "2026-11-18T09:00:00+08:00"),
      ev("ready", "2026-11-20T20:00:00+08:00"),
      ev("collected", "2026-11-21T19:00:00+08:00"),
    ],
    expectedReadyOn: "2026-11-20",
  },
  // Other customers' orders: open on the job board, or in Jun Hao's jobs
  {
    id: "MG-1049",
    customerId: "u_weiling",
    title: "Raspberry Pi 5 case",
    fileName: "pi5-case.3mf",
    fileSizeBytes: 3_100_000,
    dimensionsMm: [98, 70, 32],
    material: "petg",
    colourId: "charcoal",
    quantity: 1,
    gramsEach: 64,
    minutesEach: 250,
    pickupArea: "Tampines",
    travel: "km5",
    status: "waiting",
    createdAt: "2026-12-09T09:40:00+08:00",
    updatedAt: "2026-12-09T09:40:00+08:00",
    events: [ev("waiting", "2026-12-09T09:40:00+08:00")],
  },
  {
    id: "MG-1048",
    customerId: "u_daniel",
    title: "Bike light mount",
    fileName: "bike-light-mount.stl",
    fileSizeBytes: 820_000,
    dimensionsMm: [46, 30, 28],
    material: "petg",
    colourId: "charcoal",
    quantity: 2,
    gramsEach: 15,
    minutesEach: 80,
    pickupArea: "Pasir Ris",
    travel: "km5",
    status: "waiting",
    createdAt: "2026-12-09T08:20:00+08:00",
    updatedAt: "2026-12-09T08:20:00+08:00",
    events: [ev("waiting", "2026-12-09T08:20:00+08:00")],
  },
  {
    id: "MG-1046",
    customerId: "u_aisha",
    title: "Drawer organiser bins, 4 pcs",
    fileName: "drawer-bin.stl",
    fileSizeBytes: 1_400_000,
    dimensionsMm: [84, 84, 42],
    material: "pla",
    colourId: "grey",
    quantity: 4,
    gramsEach: 30,
    minutesEach: 98,
    pickupArea: "Tampines",
    travel: "area",
    status: "waiting",
    createdAt: "2026-12-09T07:20:00+08:00",
    updatedAt: "2026-12-09T07:20:00+08:00",
    events: [ev("waiting", "2026-12-09T07:20:00+08:00")],
  },
  {
    id: "MG-1045",
    customerId: "u_daniel",
    title: "Custom keycaps, set of 8",
    fileName: "keycaps-8.3mf",
    fileSizeBytes: 2_000_000,
    dimensionsMm: [18, 18, 11],
    material: "pla",
    colourId: "blue",
    quantity: 1,
    gramsEach: 22,
    minutesEach: 125,
    pickupArea: "Bedok",
    travel: "km10",
    status: "waiting",
    createdAt: "2026-12-09T09:20:00+08:00",
    updatedAt: "2026-12-09T09:20:00+08:00",
    events: [ev("waiting", "2026-12-09T09:20:00+08:00")],
  },
  {
    id: "MG-1043",
    customerId: "u_weiling",
    title: "Phone grip ring",
    fileName: "grip-ring.stl",
    fileSizeBytes: 300_000,
    dimensionsMm: [40, 40, 9],
    material: "tpu",
    colourId: "charcoal",
    quantity: 1,
    gramsEach: 14,
    minutesEach: 60,
    pickupArea: "Tampines",
    travel: "km5",
    status: "waiting",
    createdAt: "2026-12-09T05:20:00+08:00",
    updatedAt: "2026-12-09T05:20:00+08:00",
    events: [ev("waiting", "2026-12-09T05:20:00+08:00")],
  },
  {
    id: "MG-1041",
    customerId: "u_aisha",
    ownerId: "u_junhao",
    title: "Desk cable tray",
    fileName: "cable-tray.stl",
    fileSizeBytes: 1_800_000,
    dimensionsMm: [180, 60, 40],
    material: "pla",
    colourId: "charcoal",
    quantity: 1,
    gramsEach: 85,
    minutesEach: 290,
    pickupArea: "Tampines",
    travel: "area",
    status: "claimed",
    createdAt: "2026-12-08T19:00:00+08:00",
    updatedAt: "2026-12-09T08:00:00+08:00",
    events: [
      ev("waiting", "2026-12-08T19:00:00+08:00"),
      ev("claimed", "2026-12-09T08:00:00+08:00"),
    ],
    expectedReadyOn: "2026-12-10",
  },
  {
    id: "MG-1036",
    customerId: "u_aisha",
    ownerId: "u_junhao",
    title: "Earbud case hinge",
    fileName: "earbud-hinge.stl",
    fileSizeBytes: 200_000,
    dimensionsMm: [20, 8, 6],
    material: "petg",
    colourId: "white",
    quantity: 2,
    gramsEach: 2,
    minutesEach: 25,
    pickupArea: "Tampines",
    travel: "area",
    status: "collected",
    createdAt: "2026-12-03T10:00:00+08:00",
    updatedAt: "2026-12-05T20:10:00+08:00",
    events: [
      ev("waiting", "2026-12-03T10:00:00+08:00"),
      ev("claimed", "2026-12-03T12:00:00+08:00"),
      ev("printing", "2026-12-04T09:00:00+08:00"),
      ev("ready", "2026-12-04T18:00:00+08:00"),
      ev("collected", "2026-12-05T20:10:00+08:00"),
    ],
    expectedReadyOn: "2026-12-04",
  },
];

type Store = { users: UserRow[]; owners: OwnerRow[]; orders: OrderRow[] };

const globalStore = globalThis as unknown as { __makegoMock?: Store };

globalStore.__makegoMock ??= structuredClone({ users, owners, orders });

export const db: Store = globalStore.__makegoMock;
