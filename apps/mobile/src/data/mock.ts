import type { Colour, Order, Owner, SavedModel } from "@/data/types";

// Sample data copied from the approved design canvas. Replace with API calls later.

export const customer = {
  name: "Ru Chern",
  initials: "RC",
  postalCode: "520856",
  area: "Tampines",
};

export const colours: Colour[] = [
  { id: "white", name: "White", hex: "#f4f4f1" },
  { id: "charcoal", name: "Charcoal", hex: "#3a3d45" },
  { id: "grey", name: "Grey", hex: "#9a9ea8" },
  { id: "sand", name: "Sand", hex: "#d8c3a0" },
  { id: "blue", name: "Deep blue", hex: "#2f4a8a" },
];

export const materials = [
  { id: "PLA", label: "PLA", hint: "Rigid, indoor use" },
  { id: "PETG", label: "PETG", hint: "Tougher, handles heat" },
] as const;

/** How many owners near the customer stock each colour, per material. */
export const stock: Record<string, Record<"PLA" | "PETG", number>> = {
  white: { PLA: 6, PETG: 4 },
  charcoal: { PLA: 5, PETG: 3 },
  grey: { PLA: 4, PETG: 2 },
  sand: { PLA: 3, PETG: 1 },
  blue: { PLA: 2, PETG: 1 },
};

const fits = { ok: true, message: "Fits printers near you" };

export const savedModels: SavedModel[] = [
  {
    id: "organiser",
    name: "Modular cable organiser",
    source: "printables.com",
    parts: 3,
    size: "118 × 64 × 40 mm",
    hex: "#3a3d45",
    fit: fits,
    isNew: true,
    grams: 46,
    minutes: 200,
  },
  {
    id: "shelf",
    name: "Hex wall shelf",
    source: "makerworld.com",
    parts: 1,
    size: "180 × 156 × 90 mm",
    hex: "#d8c3a0",
    fit: fits,
    grams: 88,
    minutes: 280,
  },
  {
    id: "label",
    name: "Desk drawer label holder",
    source: "label-holder.3mf",
    parts: 1,
    size: "40 × 12 × 18 mm",
    hex: "#3a3d45",
    fit: fits,
    grams: 6,
    minutes: 25,
  },
  {
    id: "headphones",
    name: "Over-ear headphone stand",
    source: "printables.com",
    parts: 2,
    size: "140 × 110 × 270 mm",
    hex: "#9a9ea8",
    fit: {
      ok: false,
      message: "Too tall for printers near you. Scale to 94% to fit.",
    },
    grams: 120,
    minutes: 420,
  },
  {
    id: "planter",
    name: "Planter with drip tray",
    source: "thingiverse.com",
    parts: 2,
    size: "120 × 120 × 110 mm",
    hex: "#f4f4f1",
    fit: fits,
    grams: 95,
    minutes: 330,
  },
];

export const owners: Owner[] = [
  {
    id: "junhao",
    name: "Jun Hao T.",
    initials: "JH",
    area: "Tampines",
    distance: "0.8 km",
    printer: "Bambu Lab P1S",
    prints: 31,
  },
  {
    id: "priya",
    name: "Priya R.",
    initials: "PR",
    area: "Simei",
    distance: "2.1 km",
    printer: "Prusa MK4",
    prints: 18,
  },
  {
    id: "siti",
    name: "Siti N.",
    initials: "SN",
    area: "Bedok",
    distance: "3.4 km",
    printer: "Prusa MK4",
    prints: 52,
  },
  {
    id: "marcus",
    name: "Marcus L.",
    initials: "ML",
    area: "Pasir Ris",
    distance: "4.6 km",
    printer: "Creality K1",
    prints: 9,
  },
];

/** Owners nearby who can't print every line in the cart, with the reason. */
export const ineligibleOwners = [
  {
    name: "Wei Ming K.",
    initials: "WK",
    area: "Tampines",
    distance: "1.2 km",
    reason: "No PETG Charcoal",
  },
  {
    name: "Hannah O.",
    initials: "HO",
    area: "Bedok",
    distance: "3.9 km",
    reason: "Shelf too big for printer",
  },
];

export const MAX_OWNERS_FIRST_ROUND = 3;

const steps = (dates: (string | undefined)[], acceptedBy?: string) =>
  [
    "Requested",
    acceptedBy ? `Accepted by ${acceptedBy}` : "Accepted",
    "Printing",
    "Ready to collect",
    "Collected",
  ].map((label, i) => ({ label, date: dates[i] }));

export const orders: Order[] = [
  {
    id: "mg-1052",
    code: "MG-1052",
    title: "Hex wall shelf and 2 more",
    status: "requested",
    summary: "3 models · 9 pieces · Sent to 3 owners · 18 h left",
    lines: [
      {
        name: "Modular cable organiser",
        material: "PLA",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "118 × 64 × 40 mm",
        qty: 1,
      },
      {
        name: "Hex wall shelf",
        material: "PLA",
        colour: "Sand",
        hex: "#d8c3a0",
        size: "180 × 156 × 90 mm",
        qty: 2,
      },
      {
        name: "Desk drawer label holder",
        material: "PETG",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "40 × 12 × 18 mm",
        qty: 6,
      },
    ],
    grams: 258,
    minutes: 910,
    candidates: [
      { ownerId: "junhao", state: "waiting" },
      { ownerId: "siti", state: "declined", note: "Busy this week" },
      { ownerId: "marcus", state: "waiting" },
    ],
    sentAt: "today at 07:02",
    expiresIn: "18 h",
    expiresAt: "Thu 11 Dec, 07:02",
    timeline: steps(["10 Dec, 07:02"]),
  },
  {
    id: "mg-1047",
    code: "MG-1047",
    title: "Monitor riser feet and 1 more",
    status: "released",
    summary: "2 models · 6 pieces · Released by Daniel, choose again",
    lines: [
      {
        name: "Monitor riser feet",
        material: "PLA",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "60 × 60 × 35 mm",
        qty: 4,
      },
      {
        name: "Cable tidy clip",
        material: "PLA",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "30 × 18 × 12 mm",
        qty: 2,
      },
    ],
    grams: 96,
    minutes: 380,
    releasedBy: "Daniel",
    timeline: steps(["6 Dec"]),
  },
  {
    id: "mg-1041",
    code: "MG-1041",
    title: "Phone stand",
    status: "printing",
    summary: "PETG · Charcoal · ×2 · Jun Hao T., Tampines",
    lines: [
      {
        name: "Phone stand",
        material: "PETG",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "80 × 70 × 95 mm",
        qty: 2,
      },
    ],
    grams: 74,
    minutes: 260,
    owner: { ...owners[0], postalCode: "521123" },
    pickup: { window: "Fri 12 Dec, 7–9 pm", collectionCode: "3910" },
    timeline: steps(["7 Dec", "7 Dec", "9 Dec"], "Jun Hao"),
  },
  {
    id: "mg-1038",
    code: "MG-1038",
    title: "Replacement fridge knob and 2 more",
    status: "ready",
    summary: "3 models · 7 pieces · Siti N., Bedok",
    lines: [
      {
        name: "Replacement fridge knob",
        material: "PETG",
        colour: "White",
        hex: "#f4f4f1",
        size: "38 × 38 × 24 mm",
        qty: 1,
      },
      {
        name: "Cable clip",
        material: "PETG",
        colour: "White",
        hex: "#f4f4f1",
        size: "22 × 14 × 10 mm",
        qty: 4,
      },
      {
        name: "Shower caddy hook",
        material: "PETG",
        colour: "Grey",
        hex: "#9a9ea8",
        size: "60 × 18 × 45 mm",
        qty: 2,
      },
    ],
    grams: 38,
    minutes: 168,
    owner: { ...owners[2], postalCode: "460512" },
    pickup: { window: "Tue 9 Dec, 6–9 pm", collectionCode: "4827" },
    unread: 1,
    timeline: steps(["5 Dec", "5 Dec", "8 Dec", "8 Dec"], "Siti"),
  },
  {
    id: "mg-1029",
    code: "MG-1029",
    title: "Under-desk headphone hook",
    status: "collected",
    summary: "PLA · Grey · ×1 · 2 Dec",
    lines: [
      {
        name: "Under-desk headphone hook",
        material: "PLA",
        colour: "Grey",
        hex: "#9a9ea8",
        size: "70 × 40 × 55 mm",
        qty: 1,
      },
    ],
    grams: 32,
    minutes: 110,
    owner: { ...owners[1], postalCode: "529654" },
    timeline: steps(["29 Nov", "29 Nov", "30 Nov", "1 Dec", "2 Dec"], "Priya"),
  },
  {
    id: "mg-1021",
    code: "MG-1021",
    title: "Miniature knights and 1 more",
    status: "collected",
    summary: "2 models · 5 pieces · 28 Nov",
    lines: [
      {
        name: "Miniature knight",
        material: "PLA",
        colour: "Grey",
        hex: "#9a9ea8",
        size: "28 × 28 × 40 mm",
        qty: 4,
      },
      {
        name: "Castle tower",
        material: "PLA",
        colour: "Deep blue",
        hex: "#2f4a8a",
        size: "60 × 60 × 120 mm",
        qty: 1,
      },
    ],
    grams: 64,
    minutes: 290,
    owner: { ...owners[2], postalCode: "460512" },
    timeline: steps(["24 Nov", "24 Nov", "25 Nov", "27 Nov", "28 Nov"], "Siti"),
  },
];

export const statusLabel: Record<Order["status"], string> = {
  requested: "Requested",
  expired: "Expired",
  released: "Released",
  accepted: "Accepted",
  printing: "Printing",
  ready: "Ready to collect",
  collected: "Collected",
};

export function formatMinutes(minutes: number) {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} m`;
}
