/**
 * In-memory sample data, shaped like the rows the database will hold.
 * Delete this file once the data layer calls the API.
 *
 * Orders, names and models match the mobile app mock (apps/mobile/src/data/mock.ts):
 * the customer is Ru Chern, and the signed-in owner is Jun Hao T. in Tampines.
 *
 * Kept on globalThis so edits survive hot reloads in `next dev`. Changes are lost
 * when the server restarts, which is fine for mocks. Open requests are timed
 * relative to server start so they don't expire while you work.
 */

import type {
  Colour,
  MakerPrices,
  MakerProfile,
  Material,
  MaterialId,
  OrderEvent,
  OrderReport,
  OrderStatus,
  Payment,
  Printer,
  PrinterModel,
  Quote,
  RatingTag,
  TravelRange,
} from "./types";

export const MATERIALS: Material[] = [
  {
    id: "pla",
    name: "PLA",
    tag: "Most popular",
    hint: "Rigid, indoor use.",
  },
  {
    id: "petg",
    name: "PETG",
    tag: "Tougher",
    hint: "Tougher, handles heat.",
  },
  {
    id: "tpu",
    name: "TPU",
    tag: "Flexible",
    hint: "Flexible and rubbery. Slow to print.",
  },
  {
    id: "abs",
    name: "ABS",
    tag: "Heat-proof",
    hint: "Strong and handles heat, like in a car.",
  },
  {
    id: "asa",
    name: "ASA",
    tag: "Outdoor",
    hint: "Like ABS, and holds up in sun and rain.",
  },
  {
    id: "pa-cf",
    name: "PA-CF",
    tag: "Extra strong",
    hint: "Nylon with carbon fibre. Very stiff, for tough parts.",
  },
];

export const COLOURS: Record<string, Colour> = {
  white: { id: "white", name: "White", hex: "#f4f4f1" },
  charcoal: { id: "charcoal", name: "Charcoal", hex: "#3a3d45" },
  grey: { id: "grey", name: "Grey", hex: "#9a9ea8" },
  sand: { id: "sand", name: "Sand", hex: "#d8c3a0" },
  blue: { id: "blue", name: "Deep blue", hex: "#2f4a8a" },
  black: { id: "black", name: "Black", hex: "#1d1e22" },
};

/** Printer models with their build volume (width × depth × height, mm), for setup. */
export const PRINTER_MODELS: PrinterModel[] = (
  [
    ["Bambu Lab", "A1", [256, 256, 256]],
    ["Bambu Lab", "A1 mini", [180, 180, 180]],
    ["Bambu Lab", "P1P", [256, 256, 256]],
    ["Bambu Lab", "P1S", [256, 256, 256]],
    ["Bambu Lab", "X1 Carbon", [256, 256, 256]],
    ["Creality", "Ender-3 V3 SE", [220, 220, 250]],
    ["Creality", "K1", [220, 220, 250]],
    ["Creality", "K1 Max", [300, 300, 300]],
    ["Elegoo", "Neptune 4 Pro", [225, 225, 265]],
    ["Anycubic", "Kobra 3", [250, 250, 260]],
    ["Prusa", "CORE One", [250, 220, 270]],
    ["Prusa", "CORE One+", [250, 220, 270]],
    ["Prusa", "MK4S", [250, 210, 220]],
    ["Prusa", "MINI+", [180, 180, 180]],
    ["Prusa", "XL", [360, 360, 360]],
  ] as const
).map(([brand, model, [w, d, h]]) => ({
  name: `${brand} ${model}`,
  brand,
  model,
  buildVolumeMm: [w, d, h],
}));

export const AREAS = [
  "Tampines",
  "Simei",
  "Bedok",
  "Bedok North",
  "Pasir Ris",
  "Paya Lebar",
  "Jurong East",
  "Ang Mo Kio",
  "Toa Payoh",
  "Bishan",
  "Woodlands",
];

/** Area for the first two digits of a postal code (mock; the API will geocode). */
export const POSTAL_SECTOR_AREA: Record<string, string> = {
  "51": "Pasir Ris",
  "52": "Tampines",
  "46": "Bedok",
  "47": "Bedok North",
  "40": "Paya Lebar",
  "60": "Jurong East",
  "56": "Ang Mo Kio",
  "31": "Toa Payoh",
  "57": "Bishan",
  "73": "Woodlands",
};

export type UserRow = {
  id: string;
  firstName: string;
  lastInitial: string;
  initials: string;
  area: string;
  postalCode: string;
};

export type PrinterRow = Printer;

/** Owner capability on a user account. Setup fields stay unset until onboarding fills them. */
export type OwnerRow = {
  userId: string;
  area?: string;
  postalCode?: string;
  /** The declaration form. Unset until the profile step is saved. */
  profile?: MakerProfile;
  /** Empty until the printers step adds one. */
  printers: PrinterRow[];
  /** When the owner capability was added (ISO date). */
  makerSince: string;
  printsDone: number;
  acceptingJobs: boolean;
  /** New-request emails. Browser notifications are per browser, not stored here. */
  emailAlerts: boolean;
  stock: { material: MaterialId; spools: number; colourIds: string[] }[];
  /** Unset until the maker saves the prices step. */
  prices?: MakerPrices;
  /** Planning area anchor plus a fixed offset, for the customer's map. Never an address. */
  areaCenter?: { latitude: number; longitude: number };
};

export type LineRow = {
  id: string;
  name: string;
  material: MaterialId;
  colourId: string;
  quantity: number;
  /** Unset for models sent as a link: the maker checks them from the link. */
  sizeMm?: [number, number, number];
  gramsEach?: number;
  minutesEach?: number;
  /** Link to the model page. Linked lines have no files. */
  sourceUrl?: string;
  files: { name: string; sizeBytes: number }[];
  note?: string;
};

export type CandidateRow = {
  ownerId: string;
  state: "waiting" | "declined" | "accepted" | "cleared" | "expired";
  /** Distance between the customer and this owner. */
  distanceKm: number;
  /** Optional reason given when declining. */
  note?: string;
  /** The owner dismissed the "accepted by someone else" card. */
  dismissed?: boolean;
};

export type OrderRow = {
  id: string;
  customerId: string;
  /** The accepted owner, while there is one. */
  ownerId?: string;
  title: string;
  lines: LineRow[];
  pickupArea: string;
  travel: TravelRange;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
  round: number;
  /** Owners the current round was sent to. */
  candidates: CandidateRow[];
  /** Owners asked or released in earlier rounds, never asked again. */
  askedBefore: string[];
  sentAt?: string;
  expiresAt?: string;
  acceptedAt?: string;
  /** ISO date the owner said it will be ready. */
  readyOn?: string;
  /** The accepted owner's total. Cleared on release. */
  quote?: Quote;
  /** Cleared on release (refunded). */
  payment?: Payment;
  report?: OrderReport;
  printingAt?: string;
  readyAt?: string;
  pickupWindow?: string;
  /** Server only. Never sent to the owner. */
  collectionCode?: string;
  handedOverAt?: string;
  collectedAt?: string;
  printedLineIds: string[];
  /** Each release keeps that owner's own step times, since the row's are reset. */
  releases: {
    ownerId: string;
    reason: string;
    at: string;
    acceptedAt?: string;
    printingAt?: string;
    /** The customer declined the price. */
    byCustomer?: boolean;
  }[];
  cancelledAt?: string;
  /** The customer's rating of the accepted owner, once collected. */
  rating?: {
    stars: number;
    tags: RatingTag[];
    comment?: string;
    at: string;
  };
};

export type ChatMessageRow = {
  id: string;
  /** A user id, or "system". */
  authorId: string;
  text?: string;
  photo?: string;
  at: string;
};

/** One chat per order and owner: only the customer and that owner see it. */
export type ChatRow = {
  orderId: string;
  ownerId: string;
  messages: ChatMessageRow[];
  ownerLastReadAt?: string;
  customerLastReadAt?: string;
  /** When the chat turned read-only (release or cancel). */
  closedAt?: string;
  disputeOpen: boolean;
  deletedOn?: string;
};

/** The signed-in people, until Better Auth provides a session. */
export const CURRENT_CUSTOMER_ID = "u_ruchern";
export const CURRENT_OWNER_ID = "u_junhao";

const users: UserRow[] = [
  {
    id: "u_ruchern",
    firstName: "Ru Chern",
    lastInitial: "C",
    initials: "RC",
    area: "Tampines",
    postalCode: "520856",
  },
  {
    id: "u_weiling",
    firstName: "Wei Ling",
    lastInitial: "T",
    initials: "WT",
    area: "Tampines",
    postalCode: "521456",
  },
  {
    id: "u_aisha",
    firstName: "Aisha",
    lastInitial: "R",
    initials: "AR",
    area: "Simei",
    postalCode: "529889",
  },
  {
    id: "u_meixin",
    firstName: "Mei Xin",
    lastInitial: "O",
    initials: "MO",
    area: "Pasir Ris",
    postalCode: "518213",
  },
  {
    id: "u_junhao",
    firstName: "Jun Hao",
    lastInitial: "T",
    initials: "JH",
    area: "Tampines",
    postalCode: "521123",
  },
  {
    id: "u_siti",
    firstName: "Siti",
    lastInitial: "N",
    initials: "SN",
    area: "Bedok",
    postalCode: "460512",
  },
  {
    id: "u_marcus",
    firstName: "Marcus",
    lastInitial: "L",
    initials: "ML",
    area: "Pasir Ris",
    postalCode: "519610",
  },
  {
    id: "u_daniel",
    firstName: "Daniel",
    lastInitial: "W",
    initials: "DW",
    area: "Simei",
    postalCode: "529501",
  },
  {
    id: "u_priya",
    firstName: "Priya",
    lastInitial: "R",
    initials: "PR",
    area: "Simei",
    postalCode: "529340",
  },
  {
    id: "u_weiming",
    firstName: "Wei Ming",
    lastInitial: "K",
    initials: "WK",
    area: "Tampines",
    postalCode: "521870",
  },
  {
    id: "u_hannah",
    firstName: "Hannah",
    lastInitial: "O",
    initials: "HO",
    area: "Bedok",
    postalCode: "460210",
  },
  {
    id: "u_hafiz",
    firstName: "Hafiz",
    lastInitial: "M",
    initials: "HM",
    area: "Bedok North",
    postalCode: "470630",
  },
  {
    id: "u_farid",
    firstName: "Farid",
    lastInitial: "A",
    initials: "FA",
    area: "Pasir Ris",
    postalCode: "510425",
  },
  {
    id: "u_grace",
    firstName: "Grace",
    lastInitial: "L",
    initials: "GL",
    area: "Paya Lebar",
    postalCode: "400310",
  },
];

const stock = (
  material: MaterialId,
  spools: number,
  colourIds: string[],
): OwnerRow["stock"][number] => ({ material, spools, colourIds });

/** A single-colour FDM printer with a 0.4 mm nozzle, the most common setup. */
const fdm = (
  id: string,
  brand: PrinterRow["brand"],
  model: string,
  buildVolumeMm: [number, number, number],
  extra: Partial<PrinterRow> = {},
): PrinterRow => ({
  id,
  brand,
  model,
  technology: "FDM",
  buildVolumeMm,
  nozzlesMm: [0.4],
  multiColour: false,
  photos: { printer: PRINTER_PHOTO },
  ...extra,
});

/** Free Unsplash photos of prints, the same ones the mobile app's sample models use. Seeded as printers' print photos. */
const photo = (id: string) =>
  `https://images.unsplash.com/${id}?w=600&h=600&fit=crop&auto=format&q=70`;

const PRINT_PHOTOS = {
  organiser: photo("photo-1760348213270-7cd00b8c3405"),
  shelf: photo("photo-1790009678682-c2a7f1706605"),
  label: photo("photo-1650229068182-6931ccb389c2"),
  headphones: photo("photo-1646771032150-6243ff3aea4d"),
  planter: photo("photo-1604762525953-2c80447cc4a6"),
  hook: photo("photo-1644874286981-c21d8f43e2f2"),
  knight: photo("photo-1586165368502-1bad197a6461"),
  tower: photo("photo-1733395531812-de3356c63a51"),
  phoneStand: photo("photo-1617975426095-f073792aef15"),
  riser: photo("photo-1666771410140-0573b232426e"),
};

/** Seeded printers' photo, for Tinkroo's check. Customers never see it. */
const PRINTER_PHOTO = photo("photo-1603539444875-76e7684265f6");

/** Seeded rates for every Maker taking requests, so their setup is complete. */
const SEED_PRICES: MakerPrices = {
  minOrderCents: 800,
  setupFeeCents: 300,
  perGramCents: { pla: 8, petg: 9, tpu: 15, abs: 10, asa: 12, "pa-cf": 30 },
  longPrintPerHourCents: 100,
  multiColourPerModelCents: 200,
  urgentPercent: 30,
};

const owners: OwnerRow[] = [
  {
    userId: "u_junhao",
    areaCenter: { latitude: 1.358, longitude: 103.951 },
    area: "Tampines",
    postalCode: "521123",
    profile: {
      displayName: "Jun Hao Prints",
      kind: "individual",
      yearsExperience: 4,
      hours: "Weekdays 7-10 pm, weekends 10 am-6 pm",
      phone: "8123 4567",
    },
    printers: [
      fdm("p1", "Bambu Lab", "P1S", [256, 256, 256], {
        nickname: "Printer 01",
        photos: { printer: PRINTER_PHOTO, print: PRINT_PHOTOS.organiser },
        multiColour: true,
        colourSystem: "AMS",
        maxColours: 4,
        multiMaterial: true,
        enclosed: true,
        layerHeightMm: [0.08, 0.28],
      }),
      fdm("p2", "Prusa", "CORE One", [250, 220, 270], {
        nickname: "Printer 02",
        nozzlesMm: [0.4, 0.6],
        multiColour: true,
        colourSystem: "INDX",
        maxColours: 8,
        multiMaterial: true,
        enclosed: true,
        layerHeightMm: [0.05, 0.3],
      }),
    ],
    makerSince: "2026-06-02",
    printsDone: 31,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [
      stock("pla", 3, ["white", "grey", "charcoal", "sand"]),
      stock("petg", 2, ["charcoal", "white"]),
      stock("tpu", 0, []),
    ],
  },
  {
    userId: "u_siti",
    areaCenter: { latitude: 1.327, longitude: 103.934 },
    area: "Bedok",
    postalCode: "460512",
    profile: {
      displayName: "Siti's Print Corner",
      kind: "individual",
      yearsExperience: 6,
      hours: "Daily 9 am-9 pm",
    },
    printers: [
      fdm("p1", "Prusa", "MK4", [250, 210, 220], {
        nozzlesMm: [0.4, 0.6],
        layerHeightMm: [0.05, 0.3],
        photos: { printer: PRINTER_PHOTO, print: PRINT_PHOTOS.knight },
      }),
    ],
    makerSince: "2026-03-14",
    printsDone: 52,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [
      stock("pla", 4, ["white", "grey", "charcoal", "sand", "blue"]),
      stock("petg", 2, ["white", "grey", "charcoal"]),
      stock("tpu", 1, ["charcoal"]),
    ],
  },
  {
    userId: "u_marcus",
    areaCenter: { latitude: 1.368, longitude: 103.946 },
    area: "Pasir Ris",
    postalCode: "519610",
    profile: {
      displayName: "Marcus L.",
      kind: "individual",
      yearsExperience: 1,
      hours: "Weekends only",
    },
    printers: [fdm("p1", "Creality", "K1", [220, 220, 250])],
    makerSince: "2026-10-20",
    printsDone: 9,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [
      stock("pla", 2, ["white", "charcoal", "sand"]),
      stock("petg", 1, ["charcoal"]),
      stock("tpu", 1, ["charcoal"]),
    ],
  },
  {
    userId: "u_daniel",
    areaCenter: { latitude: 1.3392, longitude: 103.96 },
    area: "Simei",
    postalCode: "529501",
    profile: {
      displayName: "Daniel W.",
      kind: "individual",
      yearsExperience: 2,
    },
    printers: [fdm("p1", "Creality", "K1", [220, 220, 250])],
    makerSince: "2026-08-05",
    printsDone: 14,
    acceptingJobs: false,
    emailAlerts: true,
    stock: [stock("pla", 2, ["charcoal"]), stock("tpu", 1, ["charcoal"])],
  },
  {
    userId: "u_priya",
    areaCenter: { latitude: 1.3412, longitude: 103.957 },
    area: "Simei",
    postalCode: "529340",
    profile: {
      displayName: "Priya Makes",
      kind: "individual",
      yearsExperience: 3,
      hours: "Weeknights 8-10 pm",
    },
    printers: [
      fdm("p1", "Prusa", "MK4", [250, 210, 220], {
        layerHeightMm: [0.05, 0.3],
      }),
    ],
    makerSince: "2026-07-11",
    printsDone: 18,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [stock("pla", 3, ["white", "sand", "charcoal"])],
  },
  // More makers near Ru Chern, as in the mobile app's map
  {
    userId: "u_weiming",
    areaCenter: { latitude: 1.348, longitude: 103.938 },
    area: "Tampines",
    postalCode: "521870",
    profile: {
      displayName: "Wei Ming K.",
      kind: "individual",
      yearsExperience: 2,
    },
    printers: [fdm("p1", "Bambu Lab", "A1", [256, 256, 256])],
    makerSince: "2026-09-01",
    printsDone: 12,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [
      stock("pla", 3, ["white", "grey", "sand", "charcoal"]),
      stock("petg", 1, ["white"]),
    ],
  },
  {
    userId: "u_hannah",
    areaCenter: { latitude: 1.322, longitude: 103.926 },
    area: "Bedok",
    postalCode: "460210",
    profile: {
      displayName: "Hannah O.",
      kind: "individual",
      yearsExperience: 1,
      hours: "Weekends 10 am-4 pm",
    },
    printers: [fdm("p1", "Bambu Lab", "A1 mini", [180, 180, 180])],
    makerSince: "2026-11-02",
    printsDone: 7,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [stock("pla", 2, ["white", "grey", "sand", "charcoal"])],
  },
  {
    userId: "u_hafiz",
    areaCenter: { latitude: 1.335, longitude: 103.924 },
    area: "Bedok North",
    postalCode: "470630",
    profile: {
      displayName: "Hafiz 3D",
      kind: "individual",
      yearsExperience: 5,
      hours: "Weekdays 6-10 pm",
    },
    printers: [fdm("p1", "Prusa", "MK4", [250, 210, 220])],
    makerSince: "2026-04-18",
    printsDone: 31,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [
      stock("pla", 4, ["white", "grey", "charcoal", "sand"]),
      stock("petg", 2, ["charcoal", "white"]),
      stock("tpu", 1, ["charcoal"]),
    ],
  },
  {
    userId: "u_farid",
    areaCenter: { latitude: 1.377, longitude: 103.955 },
    area: "Pasir Ris",
    postalCode: "510425",
    profile: {
      displayName: "Farid Makes",
      kind: "business",
      uen: "53398765W",
      yearsExperience: 8,
      hours: "Mon-Sat 10 am-7 pm",
      phone: "8765 4321",
    },
    printers: [
      fdm("p1", "Bambu Lab", "X1C", [256, 256, 256], {
        photos: { printer: PRINTER_PHOTO, print: PRINT_PHOTOS.tower },
        multiColour: true,
        colourSystem: "AMS",
        maxColours: 4,
        multiMaterial: true,
        enclosed: true,
      }),
      fdm("p2", "Bambu Lab", "X1C", [256, 256, 256], { enclosed: true }),
    ],
    makerSince: "2026-02-09",
    printsDone: 64,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [
      stock("pla", 5, ["white", "grey", "charcoal", "sand", "blue"]),
      stock("petg", 3, ["charcoal", "white", "grey"]),
      stock("tpu", 1, ["charcoal"]),
      stock("abs", 2, ["black", "white"]),
      stock("asa", 1, ["black"]),
    ],
  },
  {
    userId: "u_grace",
    areaCenter: { latitude: 1.321, longitude: 103.897 },
    area: "Paya Lebar",
    postalCode: "400310",
    profile: {
      displayName: "PL Print Works",
      kind: "business",
      uen: "202412345K",
      yearsExperience: 10,
      hours: "Weekdays 9 am-6 pm",
    },
    printers: [
      fdm("p1", "Prusa", "XL", [360, 360, 360], {
        nozzlesMm: [0.4, 0.6, 0.8],
        multiColour: true,
        colourSystem: "Toolchanger",
        maxColours: 5,
        multiMaterial: true,
      }),
    ],
    makerSince: "2026-01-15",
    printsDone: 23,
    acceptingJobs: true,
    prices: SEED_PRICES,
    emailAlerts: true,
    stock: [
      stock("pla", 3, ["white", "charcoal", "blue"]),
      stock("petg", 1, ["charcoal"]),
      stock("pa-cf", 1, ["black"]),
    ],
  },
];

const ev = (status: OrderStatus, at: string): OrderEvent => ({ status, at });

const file = (name: string, mb: number) => ({
  name,
  sizeBytes: Math.round(mb * 1_000_000),
});

/** Open requests are timed from server start so the demo doesn't expire. */
const START = Date.now();
const hoursAgo = (h: number) => new Date(START - h * 3_600_000).toISOString();
const hoursAfter = (iso: string, h: number) =>
  new Date(Date.parse(iso) + h * 3_600_000).toISOString();

/** Tinkroo's fee on every paid order, in cents. */
export const SERVICE_FEE_CENTS = 130;

const orderDefaults = {
  travel: "km5" as TravelRange,
  round: 1,
  askedBefore: [] as string[],
  printedLineIds: [] as string[],
  releases: [] as OrderRow["releases"],
};

// Lines reused across orders, as in the mobile mock.
const organiser = (
  id: string,
  colourId: string,
  quantity: number,
  note?: string,
): LineRow => ({
  id,
  name: "Modular cable organiser",
  material: "pla",
  colourId,
  quantity,
  sizeMm: [118, 64, 40],
  gramsEach: 46,
  minutesEach: 200,
  files: [
    file("cable-organiser-base.stl", 1.8),
    file("cable-organiser-clip.stl", 0.4),
    file("cable-organiser-lid.stl", 0.7),
  ],
  note,
});

const labelHolder = (id: string, quantity: number): LineRow => ({
  id,
  name: "Desk drawer label holder",
  material: "petg",
  colourId: "charcoal",
  quantity,
  sizeMm: [40, 12, 18],
  gramsEach: 6,
  minutesEach: 25,
  files: [file("label-holder.3mf", 0.3)],
});

const planter = (id: string, quantity: number): LineRow => ({
  id,
  name: "Planter with drip tray",
  material: "pla",
  colourId: "white",
  quantity,
  sizeMm: [120, 120, 110],
  gramsEach: 95,
  minutesEach: 330,
  files: [file("planter.stl", 2.2), file("planter-drip-tray.stl", 0.9)],
});

const sent1052 = hoursAgo(3);
const sent1051 = hoursAgo(1);
const sent1050 = hoursAgo(15);
const accepted1048 = hoursAgo(2);
const accepted1053 = hoursAgo(1);

const orders: OrderRow[] = [
  // ---------- Ru Chern's orders (match the mobile app) ----------
  // Accepted with a price, waiting for Ru Chern to pay.
  {
    ...orderDefaults,
    id: "TK-1053",
    customerId: "u_ruchern",
    ownerId: "u_priya",
    quote: {
      totalCents: 2350,
      note: "Includes sanding the planter rim smooth.",
    },
    title: "Planter and label holders",
    lines: [planter("l1", 1), labelHolder("l2", 4)],
    pickupArea: "Tampines",
    status: "accepted",
    createdAt: hoursAgo(6),
    updatedAt: accepted1053,
    events: [ev("requested", hoursAgo(6)), ev("accepted", accepted1053)],
    candidates: [
      { ownerId: "u_priya", state: "accepted", distanceKm: 2.1 },
      { ownerId: "u_siti", state: "cleared", distanceKm: 3.4 },
    ],
    sentAt: hoursAgo(6),
    expiresAt: hoursAfter(hoursAgo(6), 24),
    acceptedAt: accepted1053,
    readyOn: "2026-12-19",
    collectionCode: "2718",
  },
  {
    ...orderDefaults,
    id: "TK-1052",
    customerId: "u_ruchern",
    title: "Hex wall shelf and 2 more",
    lines: [
      organiser("l1", "charcoal", 1, "Matte finish if you have it."),
      {
        id: "l2",
        name: "Hex wall shelf",
        material: "pla",
        colourId: "sand",
        quantity: 2,
        sizeMm: [180, 156, 90],
        gramsEach: 88,
        minutesEach: 280,
        files: [file("hex-shelf.stl", 3.1)],
      },
      labelHolder("l3", 6),
    ],
    pickupArea: "Tampines",
    status: "requested",
    createdAt: sent1052,
    updatedAt: sent1052,
    events: [ev("requested", sent1052)],
    candidates: [
      { ownerId: "u_junhao", state: "waiting", distanceKm: 0.8 },
      {
        ownerId: "u_siti",
        state: "declined",
        distanceKm: 3.4,
        note: "Busy this week",
      },
      { ownerId: "u_marcus", state: "waiting", distanceKm: 4.6 },
    ],
    sentAt: sent1052,
    expiresAt: hoursAfter(sent1052, 24),
  },
  {
    ...orderDefaults,
    id: "TK-1049",
    customerId: "u_ruchern",
    title: "Planter with drip tray and 2 more",
    lines: [planter("l1", 2), labelHolder("l2", 6), organiser("l3", "sand", 1)],
    pickupArea: "Tampines",
    status: "expired",
    createdAt: "2026-12-09T06:40:00+08:00",
    updatedAt: "2026-12-10T06:40:00+08:00",
    events: [
      ev("requested", "2026-12-09T06:40:00+08:00"),
      ev("expired", "2026-12-10T06:40:00+08:00"),
    ],
    candidates: [
      { ownerId: "u_junhao", state: "expired", distanceKm: 0.8 },
      { ownerId: "u_siti", state: "expired", distanceKm: 3.4 },
      { ownerId: "u_marcus", state: "expired", distanceKm: 4.6 },
    ],
    sentAt: "2026-12-09T06:40:00+08:00",
    expiresAt: "2026-12-10T06:40:00+08:00",
  },
  {
    ...orderDefaults,
    id: "TK-1047",
    customerId: "u_ruchern",
    title: "Monitor riser feet and 1 more",
    lines: [
      {
        id: "l1",
        name: "Monitor riser feet",
        material: "tpu",
        colourId: "charcoal",
        quantity: 4,
        sizeMm: [60, 60, 18],
        gramsEach: 18,
        minutesEach: 60,
        files: [file("riser-foot.stl", 1.1)],
      },
      {
        id: "l2",
        name: "Monitor cable tray",
        material: "pla",
        colourId: "charcoal",
        quantity: 2,
        sizeMm: [160, 40, 30],
        gramsEach: 30,
        minutesEach: 120,
        files: [file("monitor-cable-tray.stl", 1.6)],
      },
    ],
    pickupArea: "Tampines",
    status: "released",
    createdAt: "2026-12-07T20:10:00+08:00",
    updatedAt: "2026-12-09T11:20:00+08:00",
    events: [
      ev("requested", "2026-12-07T20:10:00+08:00"),
      ev("accepted", "2026-12-08T13:40:00+08:00"),
      ev("printing", "2026-12-08T15:00:00+08:00"),
      ev("released", "2026-12-09T11:20:00+08:00"),
    ],
    candidates: [
      { ownerId: "u_daniel", state: "accepted", distanceKm: 2.6 },
      { ownerId: "u_siti", state: "cleared", distanceKm: 3.4 },
      { ownerId: "u_marcus", state: "cleared", distanceKm: 4.6 },
    ],
    askedBefore: ["u_daniel", "u_siti", "u_marcus"],
    sentAt: "2026-12-07T20:10:00+08:00",
    expiresAt: "2026-12-08T20:10:00+08:00",
    acceptedAt: "2026-12-08T13:40:00+08:00",
    printingAt: "2026-12-08T15:00:00+08:00",
    releases: [
      {
        ownerId: "u_daniel",
        reason:
          "My printer's nozzle is clogged and the part won't arrive until next week.",
        at: "2026-12-09T11:20:00+08:00",
        acceptedAt: "2026-12-08T13:40:00+08:00",
        printingAt: "2026-12-08T15:00:00+08:00",
      },
    ],
  },
  {
    ...orderDefaults,
    id: "TK-1041",
    customerId: "u_ruchern",
    ownerId: "u_junhao",
    quote: { totalCents: 5840 },
    title: "Phone stand",
    lines: [
      {
        id: "l1",
        name: "Phone stand",
        material: "petg",
        colourId: "charcoal",
        quantity: 2,
        sizeMm: [80, 70, 95],
        gramsEach: 37,
        minutesEach: 130,
        files: [file("phone-stand-v2.stl", 2.4)],
      },
    ],
    pickupArea: "Tampines",
    status: "printing",
    createdAt: "2026-12-06T21:30:00+08:00",
    updatedAt: "2026-12-09T09:30:00+08:00",
    events: [
      ev("requested", "2026-12-06T21:30:00+08:00"),
      ev("accepted", "2026-12-07T10:05:00+08:00"),
      ev("printing", "2026-12-09T09:30:00+08:00"),
    ],
    candidates: [
      { ownerId: "u_junhao", state: "accepted", distanceKm: 0.8 },
      { ownerId: "u_priya", state: "cleared", distanceKm: 2.1 },
      { ownerId: "u_siti", state: "cleared", distanceKm: 3.4 },
    ],
    sentAt: "2026-12-06T21:30:00+08:00",
    expiresAt: "2026-12-07T21:30:00+08:00",
    acceptedAt: "2026-12-07T10:05:00+08:00",
    readyOn: "2026-12-12",
    printingAt: "2026-12-09T09:30:00+08:00",
    collectionCode: "3910",
  },
  {
    ...orderDefaults,
    id: "TK-1038",
    customerId: "u_ruchern",
    ownerId: "u_siti",
    quote: { totalCents: 2350 },
    title: "Replacement fridge knob and 2 more",
    lines: [
      {
        id: "l1",
        name: "Replacement fridge knob",
        material: "petg",
        colourId: "white",
        quantity: 1,
        sizeMm: [38, 38, 24],
        gramsEach: 12,
        minutesEach: 56,
        files: [file("fridge-knob.stl", 0.4)],
      },
      {
        id: "l2",
        name: "Cable clip",
        material: "petg",
        colourId: "white",
        quantity: 4,
        sizeMm: [22, 14, 10],
        gramsEach: 3,
        minutesEach: 17,
        files: [file("cable-clip.stl", 0.2)],
      },
      {
        id: "l3",
        name: "Shower caddy hook",
        material: "petg",
        colourId: "grey",
        quantity: 2,
        sizeMm: [60, 18, 45],
        gramsEach: 7,
        minutesEach: 22,
        files: [file("caddy-hook.stl", 0.5)],
      },
    ],
    pickupArea: "Tampines",
    travel: "km10",
    status: "ready",
    createdAt: "2026-12-05T08:30:00+08:00",
    updatedAt: "2026-12-08T20:30:00+08:00",
    events: [
      ev("requested", "2026-12-05T08:30:00+08:00"),
      ev("accepted", "2026-12-05T12:55:00+08:00"),
      ev("printing", "2026-12-08T09:00:00+08:00"),
      ev("ready", "2026-12-08T20:30:00+08:00"),
    ],
    candidates: [{ ownerId: "u_siti", state: "accepted", distanceKm: 3.4 }],
    acceptedAt: "2026-12-05T12:55:00+08:00",
    readyOn: "2026-12-09",
    printingAt: "2026-12-08T09:00:00+08:00",
    readyAt: "2026-12-08T20:30:00+08:00",
    pickupWindow: "Tue 9 Dec, 6–9 pm",
    collectionCode: "4827",
    printedLineIds: ["l1", "l2", "l3"],
  },
  {
    ...orderDefaults,
    id: "TK-1029",
    customerId: "u_ruchern",
    ownerId: "u_siti",
    quote: { totalCents: 1800 },
    title: "Under-desk headphone hook and 2 more",
    lines: [
      {
        id: "l1",
        name: "Under-desk headphone hook",
        material: "pla",
        colourId: "grey",
        quantity: 1,
        sizeMm: [70, 40, 55],
        gramsEach: 32,
        minutesEach: 110,
        files: [file("headphone-hook.stl", 0.9)],
      },
      labelHolder("l2", 4),
      planter("l3", 2),
    ],
    pickupArea: "Tampines",
    travel: "km10",
    status: "collected",
    createdAt: "2026-12-03T09:00:00+08:00",
    updatedAt: "2026-12-10T18:45:00+08:00",
    events: [
      ev("requested", "2026-12-03T09:00:00+08:00"),
      ev("accepted", "2026-12-03T11:00:00+08:00"),
      ev("printing", "2026-12-05T09:00:00+08:00"),
      ev("ready", "2026-12-09T10:00:00+08:00"),
      ev("collected", "2026-12-10T18:45:00+08:00"),
    ],
    candidates: [{ ownerId: "u_siti", state: "accepted", distanceKm: 3.4 }],
    acceptedAt: "2026-12-03T11:00:00+08:00",
    readyOn: "2026-12-09",
    printingAt: "2026-12-05T09:00:00+08:00",
    readyAt: "2026-12-09T10:00:00+08:00",
    pickupWindow: "Tue 9 Dec, 6–9 pm",
    collectionCode: "2265",
    handedOverAt: "2026-12-10T18:42:00+08:00",
    collectedAt: "2026-12-10T18:45:00+08:00",
    printedLineIds: ["l1", "l2", "l3"],
  },
  {
    ...orderDefaults,
    id: "TK-1021",
    customerId: "u_ruchern",
    ownerId: "u_siti",
    quote: { totalCents: 1250 },
    title: "Miniature knights and 1 more",
    lines: [
      {
        id: "l1",
        name: "Miniature knight",
        material: "pla",
        colourId: "grey",
        quantity: 4,
        sizeMm: [28, 28, 40],
        gramsEach: 9,
        minutesEach: 45,
        files: [file("knight.stl", 5.2)],
      },
      {
        id: "l2",
        name: "Castle tower",
        material: "pla",
        colourId: "blue",
        quantity: 1,
        sizeMm: [60, 60, 120],
        gramsEach: 28,
        minutesEach: 110,
        files: [file("castle-tower.stl", 2.8), file("castle-roof.stl", 0.9)],
      },
    ],
    pickupArea: "Tampines",
    travel: "km10",
    status: "collected",
    createdAt: "2026-11-24T10:00:00+08:00",
    updatedAt: "2026-11-28T17:20:00+08:00",
    events: [
      ev("requested", "2026-11-24T10:00:00+08:00"),
      ev("accepted", "2026-11-24T13:00:00+08:00"),
      ev("printing", "2026-11-25T09:00:00+08:00"),
      ev("ready", "2026-11-27T20:00:00+08:00"),
      ev("collected", "2026-11-28T17:20:00+08:00"),
    ],
    candidates: [{ ownerId: "u_siti", state: "accepted", distanceKm: 3.4 }],
    acceptedAt: "2026-11-24T13:00:00+08:00",
    readyOn: "2026-11-27",
    printingAt: "2026-11-25T09:00:00+08:00",
    readyAt: "2026-11-27T20:00:00+08:00",
    collectionCode: "7731",
    handedOverAt: "2026-11-28T17:18:00+08:00",
    collectedAt: "2026-11-28T17:20:00+08:00",
    printedLineIds: ["l1", "l2"],
    rating: {
      stars: 5,
      tags: ["clean", "on-time", "easy-pickup"],
      comment: "The knights came out with lovely detail.",
      at: "2026-11-28T19:00:00+08:00",
    },
  },

  // ---------- Other customers' orders sent to Jun Hao ----------
  {
    ...orderDefaults,
    id: "TK-1051",
    customerId: "u_weiling",
    title: "Plant pot drip tray",
    lines: [
      {
        id: "l1",
        name: "Plant pot drip tray",
        material: "pla",
        colourId: "sand",
        quantity: 1,
        sizeMm: [120, 120, 14],
        gramsEach: 46,
        minutesEach: 135,
        files: [file("drip-tray-120.stl", 0.8)],
      },
    ],
    pickupArea: "Tampines",
    status: "requested",
    createdAt: sent1051,
    updatedAt: sent1051,
    events: [ev("requested", sent1051)],
    candidates: [
      { ownerId: "u_junhao", state: "waiting", distanceKm: 0.6 },
      { ownerId: "u_weiming", state: "waiting", distanceKm: 1.1 },
      { ownerId: "u_priya", state: "waiting", distanceKm: 2.0 },
    ],
    sentAt: sent1051,
    expiresAt: hoursAfter(sent1051, 24),
  },
  {
    ...orderDefaults,
    id: "TK-1050",
    customerId: "u_aisha",
    title: "Drawer organiser bins, 4 pcs",
    lines: [
      {
        id: "l1",
        name: "Drawer organiser bin",
        material: "pla",
        colourId: "grey",
        quantity: 4,
        sizeMm: [84, 84, 42],
        gramsEach: 30,
        minutesEach: 98,
        files: [file("drawer-bin.stl", 1.4)],
      },
    ],
    pickupArea: "Simei",
    status: "requested",
    createdAt: sent1050,
    updatedAt: sent1050,
    events: [ev("requested", sent1050)],
    candidates: [
      { ownerId: "u_junhao", state: "waiting", distanceKm: 2.6 },
      { ownerId: "u_siti", state: "waiting", distanceKm: 2.9 },
    ],
    sentAt: sent1050,
    expiresAt: hoursAfter(sent1050, 24),
  },
  {
    ...orderDefaults,
    id: "TK-1048",
    customerId: "u_meixin",
    ownerId: "u_marcus",
    quote: { totalCents: 3200 },
    title: "Bike light mount",
    lines: [
      {
        id: "l1",
        name: "Bike light mount",
        material: "petg",
        colourId: "charcoal",
        quantity: 2,
        sizeMm: [46, 30, 28],
        gramsEach: 15,
        minutesEach: 80,
        files: [file("bike-light-mount.stl", 0.8)],
      },
    ],
    pickupArea: "Pasir Ris",
    status: "accepted",
    createdAt: hoursAgo(5),
    updatedAt: accepted1048,
    events: [ev("requested", hoursAgo(5)), ev("accepted", accepted1048)],
    candidates: [
      { ownerId: "u_junhao", state: "cleared", distanceKm: 3.1 },
      { ownerId: "u_marcus", state: "accepted", distanceKm: 0.9 },
    ],
    sentAt: hoursAgo(5),
    expiresAt: hoursAfter(hoursAgo(5), 24),
    acceptedAt: accepted1048,
    readyOn: "2026-12-13",
    collectionCode: "6604",
  },
  {
    ...orderDefaults,
    id: "TK-1046",
    customerId: "u_aisha",
    ownerId: "u_junhao",
    quote: { totalCents: 2780 },
    title: "Desk cable tray and 1 more",
    lines: [
      {
        id: "l1",
        name: "Desk cable tray",
        material: "pla",
        colourId: "charcoal",
        quantity: 1,
        sizeMm: [180, 60, 40],
        gramsEach: 85,
        minutesEach: 290,
        files: [file("cable-tray.stl", 1.8)],
      },
      {
        id: "l2",
        name: "Cable tray clip",
        material: "pla",
        colourId: "charcoal",
        quantity: 4,
        sizeMm: [30, 20, 15],
        gramsEach: 4,
        minutesEach: 20,
        files: [file("cable-tray-clip.stl", 0.2)],
      },
    ],
    pickupArea: "Simei",
    status: "accepted",
    createdAt: "2026-12-09T22:10:00+08:00",
    updatedAt: "2026-12-10T09:15:00+08:00",
    events: [
      ev("requested", "2026-12-09T22:10:00+08:00"),
      ev("accepted", "2026-12-10T09:15:00+08:00"),
    ],
    candidates: [
      { ownerId: "u_junhao", state: "accepted", distanceKm: 2.6 },
      { ownerId: "u_priya", state: "cleared", distanceKm: 0.7 },
    ],
    sentAt: "2026-12-09T22:10:00+08:00",
    expiresAt: "2026-12-10T22:10:00+08:00",
    acceptedAt: "2026-12-10T09:15:00+08:00",
    readyOn: "2026-12-13",
    collectionCode: "8150",
  },
  {
    ...orderDefaults,
    id: "TK-1045",
    customerId: "u_weiling",
    ownerId: "u_junhao",
    quote: { totalCents: 1960 },
    title: "Cable clips, set of 6",
    lines: [
      {
        id: "l1",
        name: "Cable clips, set of 6",
        material: "pla",
        colourId: "white",
        quantity: 1,
        sizeMm: [24, 18, 12],
        gramsEach: 18,
        minutesEach: 80,
        files: [file("cable-clip-6x.3mf", 0.6)],
      },
    ],
    pickupArea: "Tampines",
    status: "ready",
    createdAt: "2026-12-08T07:10:00+08:00",
    updatedAt: "2026-12-10T15:00:00+08:00",
    events: [
      ev("requested", "2026-12-08T07:10:00+08:00"),
      ev("accepted", "2026-12-08T08:30:00+08:00"),
      ev("printing", "2026-12-09T19:00:00+08:00"),
      ev("ready", "2026-12-10T15:00:00+08:00"),
    ],
    candidates: [
      { ownerId: "u_junhao", state: "accepted", distanceKm: 0.6 },
      { ownerId: "u_weiming", state: "cleared", distanceKm: 1.1 },
    ],
    sentAt: "2026-12-08T07:10:00+08:00",
    expiresAt: "2026-12-09T07:10:00+08:00",
    acceptedAt: "2026-12-08T08:30:00+08:00",
    readyOn: "2026-12-10",
    printingAt: "2026-12-09T19:00:00+08:00",
    readyAt: "2026-12-10T15:00:00+08:00",
    pickupWindow: "Thu 11 Dec, 6–9 pm",
    collectionCode: "5172",
    printedLineIds: ["l1"],
  },
  {
    ...orderDefaults,
    id: "TK-1043",
    customerId: "u_meixin",
    title: "Gridfinity bins, set of 6",
    lines: [
      {
        id: "l1",
        name: "Gridfinity bin 2×1",
        material: "petg",
        colourId: "white",
        quantity: 6,
        sizeMm: [84, 42, 49],
        gramsEach: 14,
        minutesEach: 55,
        files: [file("gridfinity-bin-2x1.stl", 0.9)],
      },
    ],
    pickupArea: "Pasir Ris",
    status: "released",
    createdAt: "2026-12-07T09:00:00+08:00",
    updatedAt: "2026-12-09T18:30:00+08:00",
    events: [
      ev("requested", "2026-12-07T09:00:00+08:00"),
      ev("accepted", "2026-12-07T12:20:00+08:00"),
      ev("released", "2026-12-09T18:30:00+08:00"),
    ],
    candidates: [
      { ownerId: "u_junhao", state: "accepted", distanceKm: 3.1 },
      { ownerId: "u_marcus", state: "cleared", distanceKm: 0.9 },
    ],
    askedBefore: ["u_junhao", "u_marcus"],
    sentAt: "2026-12-07T09:00:00+08:00",
    expiresAt: "2026-12-08T09:00:00+08:00",
    acceptedAt: "2026-12-07T12:20:00+08:00",
    releases: [
      {
        ownerId: "u_junhao",
        reason:
          "I'm away from Friday for a week, so I can't make the pickup time.",
        at: "2026-12-09T18:30:00+08:00",
        acceptedAt: "2026-12-07T12:20:00+08:00",
      },
    ],
  },
  {
    ...orderDefaults,
    id: "TK-1040",
    customerId: "u_aisha",
    ownerId: "u_junhao",
    quote: { totalCents: 2100 },
    title: "Camera strap clips",
    lines: [
      {
        id: "l1",
        name: "Camera strap clip",
        material: "pla",
        colourId: "charcoal",
        quantity: 2,
        sizeMm: [32, 20, 12],
        gramsEach: 5,
        minutesEach: 30,
        files: [file("strap-clip.stl", 0.3)],
      },
    ],
    pickupArea: "Simei",
    status: "cancelled",
    createdAt: "2026-12-06T18:00:00+08:00",
    updatedAt: "2026-12-09T11:02:00+08:00",
    events: [
      ev("requested", "2026-12-06T18:00:00+08:00"),
      ev("accepted", "2026-12-07T08:40:00+08:00"),
      ev("printing", "2026-12-08T10:00:00+08:00"),
      ev("cancelled", "2026-12-09T11:02:00+08:00"),
    ],
    candidates: [{ ownerId: "u_junhao", state: "accepted", distanceKm: 2.6 }],
    acceptedAt: "2026-12-07T08:40:00+08:00",
    readyOn: "2026-12-10",
    printingAt: "2026-12-08T10:00:00+08:00",
    collectionCode: "2290",
    cancelledAt: "2026-12-09T11:02:00+08:00",
  },
  {
    ...orderDefaults,
    id: "TK-1027",
    customerId: "u_aisha",
    ownerId: "u_junhao",
    quote: { totalCents: 1500 },
    title: "Gridfinity baseplate",
    lines: [
      {
        id: "l1",
        name: "Gridfinity baseplate",
        material: "pla",
        colourId: "grey",
        quantity: 1,
        sizeMm: [168, 168, 5],
        gramsEach: 60,
        minutesEach: 180,
        files: [file("gridfinity-baseplate-4x4.stl", 1.2)],
      },
    ],
    pickupArea: "Simei",
    status: "collected",
    createdAt: "2026-12-05T20:00:00+08:00",
    updatedAt: "2026-12-08T19:30:00+08:00",
    events: [
      ev("requested", "2026-12-05T20:00:00+08:00"),
      ev("accepted", "2026-12-06T09:00:00+08:00"),
      ev("printing", "2026-12-06T10:00:00+08:00"),
      ev("ready", "2026-12-07T18:00:00+08:00"),
      ev("collected", "2026-12-08T19:30:00+08:00"),
    ],
    candidates: [{ ownerId: "u_junhao", state: "accepted", distanceKm: 2.6 }],
    acceptedAt: "2026-12-06T09:00:00+08:00",
    readyOn: "2026-12-07",
    printingAt: "2026-12-06T10:00:00+08:00",
    readyAt: "2026-12-07T18:00:00+08:00",
    pickupWindow: "Mon 8 Dec, 7–10 pm",
    collectionCode: "1946",
    handedOverAt: "2026-12-08T19:25:00+08:00",
    collectedAt: "2026-12-08T19:30:00+08:00",
    printedLineIds: ["l1"],
  },
  {
    ...orderDefaults,
    id: "TK-1022",
    customerId: "u_meixin",
    ownerId: "u_junhao",
    quote: { totalCents: 900 },
    title: "Camera cold-shoe mount",
    lines: [
      {
        id: "l1",
        name: "Camera cold-shoe mount",
        material: "petg",
        colourId: "charcoal",
        quantity: 1,
        sizeMm: [40, 20, 18],
        gramsEach: 8,
        minutesEach: 40,
        files: [file("cold-shoe-mount.stl", 0.4)],
      },
    ],
    pickupArea: "Pasir Ris",
    status: "collected",
    createdAt: "2026-11-23T10:00:00+08:00",
    updatedAt: "2026-11-26T19:00:00+08:00",
    events: [
      ev("requested", "2026-11-23T10:00:00+08:00"),
      ev("accepted", "2026-11-23T12:00:00+08:00"),
      ev("printing", "2026-11-24T09:00:00+08:00"),
      ev("ready", "2026-11-25T18:00:00+08:00"),
      ev("collected", "2026-11-26T19:00:00+08:00"),
    ],
    candidates: [{ ownerId: "u_junhao", state: "accepted", distanceKm: 3.1 }],
    acceptedAt: "2026-11-23T12:00:00+08:00",
    readyOn: "2026-11-25",
    printingAt: "2026-11-24T09:00:00+08:00",
    readyAt: "2026-11-25T18:00:00+08:00",
    pickupWindow: "Wed 26 Nov, 6–9 pm",
    collectionCode: "5530",
    handedOverAt: "2026-11-26T18:58:00+08:00",
    collectedAt: "2026-11-26T19:00:00+08:00",
    printedLineIds: ["l1"],
  },
];

// Every order past acceptance was paid an hour after it, except TK-1053 and
// any order nobody kept (requested, expired, released).
for (const row of orders) {
  if (!row.acceptedAt || row.id === "TK-1053" || !row.quote) continue;
  if (["requested", "expired", "released"].includes(row.status)) continue;
  const at = hoursAfter(row.acceptedAt, 1);
  row.payment = {
    method: "apple_pay",
    at,
    totalCents: row.quote.totalCents + SERVICE_FEE_CENTS,
    receiptNumber: `R-${at.slice(0, 10).replaceAll("-", "")}-${row.id.slice(3)}`,
  };
}

const sys = (id: string, text: string, at: string): ChatMessageRow => ({
  id,
  authorId: "system",
  text,
  at,
});

const chats: ChatRow[] = [
  {
    orderId: "TK-1053",
    ownerId: "u_priya",
    disputeOpen: false,
    ownerLastReadAt: accepted1053,
    customerLastReadAt: accepted1053,
    messages: [
      sys("m1", "Order TK-1053 accepted · 2 models, 5 pieces", accepted1053),
    ],
  },
  {
    orderId: "TK-1041",
    ownerId: "u_junhao",
    disputeOpen: false,
    ownerLastReadAt: "2026-12-09T09:30:00+08:00",
    customerLastReadAt: "2026-12-09T09:30:00+08:00",
    messages: [
      sys(
        "m1",
        "Order TK-1041 accepted · 1 model, 2 pieces · 7 Dec",
        "2026-12-07T10:05:00+08:00",
      ),
      {
        id: "m2",
        authorId: "u_junhao",
        text: "Hi Ru Chern, I have PETG Charcoal loaded. Both stands should be ready by Friday.",
        at: "2026-12-07T10:12:00+08:00",
      },
      {
        id: "m3",
        authorId: "u_ruchern",
        text: "Great, thanks. Friday evening works for me.",
        at: "2026-12-07T10:20:00+08:00",
      },
      sys("m4", "Order TK-1041 printing · 9 Dec", "2026-12-09T09:30:00+08:00"),
    ],
  },
  {
    orderId: "TK-1046",
    ownerId: "u_junhao",
    disputeOpen: false,
    ownerLastReadAt: "2026-12-10T09:15:00+08:00",
    messages: [
      sys(
        "m1",
        "Order TK-1046 accepted · 2 models, 5 pieces · 10 Dec",
        "2026-12-10T09:15:00+08:00",
      ),
      {
        id: "m2",
        authorId: "u_aisha",
        text: "Hi Jun Hao, thanks for taking it. No rush, Saturday is fine.",
        at: "2026-12-10T09:40:00+08:00",
      },
    ],
  },
  {
    orderId: "TK-1045",
    ownerId: "u_junhao",
    disputeOpen: false,
    ownerLastReadAt: "2026-12-10T15:00:00+08:00",
    messages: [
      sys(
        "m1",
        "Order TK-1045 accepted · 1 model, 1 piece · 8 Dec",
        "2026-12-08T08:30:00+08:00",
      ),
      sys("m2", "Order TK-1045 printing · 9 Dec", "2026-12-09T19:00:00+08:00"),
      {
        id: "m3",
        authorId: "u_junhao",
        photo: "bed",
        text: "All 6 clips came out clean.",
        at: "2026-12-10T14:55:00+08:00",
      },
      sys(
        "m4",
        "Order TK-1045 ready to collect · Thu 11 Dec, 6–9 pm",
        "2026-12-10T15:00:00+08:00",
      ),
      {
        id: "m5",
        authorId: "u_junhao",
        text: "Meet at the void deck of my block? Message me when you're near and I'll come down.",
        at: "2026-12-10T15:01:00+08:00",
      },
      {
        id: "m6",
        authorId: "u_weiling",
        text: "Sounds good. I'll be there around 7 pm.",
        at: "2026-12-10T16:52:00+08:00",
      },
    ],
  },
  {
    orderId: "TK-1043",
    ownerId: "u_junhao",
    disputeOpen: false,
    closedAt: "2026-12-09T18:30:00+08:00",
    ownerLastReadAt: "2026-12-09T18:30:00+08:00",
    messages: [
      sys(
        "m1",
        "Order TK-1043 accepted · 1 model, 6 pieces · 7 Dec",
        "2026-12-07T12:20:00+08:00",
      ),
      {
        id: "m2",
        authorId: "u_meixin",
        text: "Hi! Could they be ready by Saturday?",
        at: "2026-12-07T12:40:00+08:00",
      },
      {
        id: "m3",
        authorId: "u_junhao",
        text: "Sorry Mei Xin, I have to travel from Friday, so I can't hand them over in time. I'm releasing the order so you can choose someone else.",
        at: "2026-12-09T18:25:00+08:00",
      },
      sys(
        "m4",
        "You released the order · 9 Dec 18:30",
        "2026-12-09T18:30:00+08:00",
      ),
    ],
  },
  {
    orderId: "TK-1040",
    ownerId: "u_junhao",
    disputeOpen: false,
    closedAt: "2026-12-09T11:02:00+08:00",
    ownerLastReadAt: "2026-12-09T11:02:00+08:00",
    messages: [
      sys(
        "m1",
        "Order TK-1040 accepted · 1 model, 2 pieces · 7 Dec",
        "2026-12-07T08:40:00+08:00",
      ),
      sys("m2", "Order TK-1040 printing · 8 Dec", "2026-12-08T10:00:00+08:00"),
      {
        id: "m3",
        authorId: "u_aisha",
        text: "Sorry Jun Hao, I found clips at a shop that fit, so I'm cancelling.",
        at: "2026-12-09T10:58:00+08:00",
      },
      sys(
        "m4",
        "Aisha cancelled the order · 9 Dec 11:02",
        "2026-12-09T11:02:00+08:00",
      ),
    ],
  },
  {
    orderId: "TK-1027",
    ownerId: "u_junhao",
    disputeOpen: false,
    ownerLastReadAt: "2026-12-08T19:40:00+08:00",
    messages: [
      sys(
        "m1",
        "Order TK-1027 ready to collect · Mon 8 Dec, 7–10 pm",
        "2026-12-07T18:00:00+08:00",
      ),
      {
        id: "m2",
        authorId: "u_aisha",
        text: "I'm at the lift lobby now.",
        at: "2026-12-08T19:20:00+08:00",
      },
      sys(
        "m3",
        "You handed over the piece · 8 Dec 19:25",
        "2026-12-08T19:25:00+08:00",
      ),
      sys(
        "m4",
        "Aisha marked the order collected · 8 Dec 19:30",
        "2026-12-08T19:30:00+08:00",
      ),
      {
        id: "m5",
        authorId: "u_aisha",
        text: "Fits my drawer perfectly. Thanks!",
        at: "2026-12-08T19:38:00+08:00",
      },
    ],
  },
  {
    orderId: "TK-1022",
    ownerId: "u_junhao",
    disputeOpen: false,
    deletedOn: "2026-12-03T19:00:00+08:00",
    messages: [],
  },
  // Daniel's released TK-1047, as in the read-only chat design
  {
    orderId: "TK-1047",
    ownerId: "u_daniel",
    disputeOpen: false,
    closedAt: "2026-12-09T11:20:00+08:00",
    ownerLastReadAt: "2026-12-09T11:20:00+08:00",
    customerLastReadAt: "2026-12-09T11:20:00+08:00",
    messages: [
      sys(
        "m1",
        "Order TK-1047 accepted · 2 models, 6 pieces · 8 Dec",
        "2026-12-08T13:40:00+08:00",
      ),
      {
        id: "m2",
        authorId: "u_daniel",
        text: "Hi Ru Chern, got your order. Feet in charcoal TPU and the cable tray in charcoal PLA, right?",
        at: "2026-12-08T14:05:00+08:00",
      },
      {
        id: "m3",
        authorId: "u_ruchern",
        text: "Yes, that's right. No rush on it.",
        at: "2026-12-08T14:20:00+08:00",
      },
      sys("m4", "Order TK-1047 printing · 8 Dec", "2026-12-08T15:00:00+08:00"),
      {
        id: "m5",
        authorId: "u_daniel",
        text: "Bad news: my nozzle clogged on the first foot. The part won't come until next week, so I'm releasing the order so you're not stuck waiting. Sorry!",
        at: "2026-12-09T11:15:00+08:00",
      },
      sys(
        "m6",
        "You released the order · 9 Dec 11:20",
        "2026-12-09T11:20:00+08:00",
      ),
    ],
  },
  // ---------- Ru Chern's chats with Siti (match the mobile app) ----------
  {
    orderId: "TK-1038",
    ownerId: "u_siti",
    disputeOpen: false,
    ownerLastReadAt: "2026-12-08T20:33:00+08:00",
    customerLastReadAt: "2026-12-08T09:00:00+08:00",
    messages: [
      sys(
        "m1",
        "Siti accepted your request · 5 Dec",
        "2026-12-05T12:55:00+08:00",
      ),
      {
        id: "m2",
        authorId: "u_siti",
        text: "Hi Ru Chern, I can print all three. For the knob, is the hole round or D-shaped?",
        at: "2026-12-05T13:02:00+08:00",
      },
      {
        id: "m3",
        authorId: "u_ruchern",
        photo: "knob-shaft",
        text: "D-shaped. About 6 mm across, 4.5 mm on the flat side.",
        at: "2026-12-05T13:10:00+08:00",
      },
      {
        id: "m4",
        authorId: "u_siti",
        text: "Thanks. I will print a test ring first to check the fit.",
        at: "2026-12-05T13:14:00+08:00",
      },
      sys("m5", "Printing started · 8 Dec", "2026-12-08T09:00:00+08:00"),
      {
        id: "m6",
        authorId: "u_siti",
        photo: "test-ring",
        text: "Done. The test ring is snug on a 6 mm shaft, so the knob should fit.",
        at: "2026-12-08T20:31:00+08:00",
      },
      {
        id: "m7",
        authorId: "u_siti",
        text: "The 4 cable clips and 2 caddy hooks are done too. All 7 pieces are in one bag.",
        at: "2026-12-08T20:32:00+08:00",
      },
      sys(
        "m8",
        "Ready to collect · Tue 9 Dec, 6–9 pm",
        "2026-12-08T20:32:30+08:00",
      ),
      {
        id: "m9",
        authorId: "u_siti",
        text: "Meet at the lift lobby of my block? Message me when you are near and I will come down.",
        at: "2026-12-08T20:33:00+08:00",
      },
    ],
  },
  {
    orderId: "TK-1029",
    ownerId: "u_siti",
    disputeOpen: false,
    ownerLastReadAt: "2026-12-10T19:05:00+08:00",
    customerLastReadAt: "2026-12-10T19:05:00+08:00",
    messages: [
      sys(
        "m1",
        "Ready to collect · Tue 9 Dec, 6–9 pm",
        "2026-12-09T10:00:00+08:00",
      ),
      {
        id: "m2",
        authorId: "u_ruchern",
        text: "Sorry, I could not make it yesterday. Is 6:30 pm today okay?",
        at: "2026-12-10T09:15:00+08:00",
      },
      {
        id: "m3",
        authorId: "u_siti",
        text: "Sure. Same place, the lift lobby.",
        at: "2026-12-10T09:40:00+08:00",
      },
      {
        id: "m4",
        authorId: "u_ruchern",
        text: "I am at the lift lobby now.",
        at: "2026-12-10T18:38:00+08:00",
      },
      sys(
        "m5",
        "Siti handed over all 7 pieces · 10 Dec 18:42",
        "2026-12-10T18:42:00+08:00",
      ),
      sys(
        "m6",
        "You marked the order collected · 10 Dec 18:45",
        "2026-12-10T18:45:00+08:00",
      ),
      {
        id: "m7",
        authorId: "u_ruchern",
        text: "The hook fits perfectly and the planters look great. Thanks, Siti!",
        at: "2026-12-10T19:02:00+08:00",
      },
      {
        id: "m8",
        authorId: "u_siti",
        text: "Glad it worked. Enjoy the planters!",
        at: "2026-12-10T19:05:00+08:00",
      },
    ],
  },
  {
    orderId: "TK-1021",
    ownerId: "u_siti",
    disputeOpen: false,
    deletedOn: "2026-12-05T17:20:00+08:00",
    messages: [],
  },
];

type Store = {
  users: UserRow[];
  owners: OwnerRow[];
  orders: OrderRow[];
  chats: ChatRow[];
  /** When each customer last opened their notifications (ISO), by user id. */
  notificationsReadAt: Record<string, string>;
};

const globalStore = globalThis as unknown as { __tinkrooMockV8?: Store };

globalStore.__tinkrooMockV8 ??= structuredClone({
  users,
  owners,
  orders,
  chats,
  notificationsReadAt: {},
});

export const db: Store = globalStore.__tinkrooMockV8;
