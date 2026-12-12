import type {
  ChatMessage,
  Colour,
  Material,
  Order,
  Owner,
  SavedModel,
} from "@mobile/data/types";

// Sample data copied from the approved design canvas. Replace with API calls later.

/** Free Unsplash photos standing in for model previews and chat photos. */
const photo = (id: string) =>
  `https://images.unsplash.com/${id}?w=600&h=600&fit=crop&auto=format&q=70`;

export const customer = {
  name: "Ru Chern",
  initials: "RC",
  postalCode: "520856",
  area: "Tampines",
  /** Mock position of the customer for the map, near Tampines. */
  location: { latitude: 1.3525, longitude: 103.9446 },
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

/** How many makers near the customer stock each colour, per material. */
export const stock: Record<string, Partial<Record<Material, number>>> = {
  white: { PLA: 6, PETG: 4 },
  charcoal: { PLA: 5, PETG: 3 },
  grey: { PLA: 4, PETG: 2 },
  sand: { PLA: 3, PETG: 1 },
  blue: { PLA: 2, PETG: 1 },
};

const fits = { ok: true, message: "Fits makers near you" };

export const savedModels: SavedModel[] = [
  {
    id: "organiser",
    name: "Modular cable organiser",
    image: photo("photo-1760348213270-7cd00b8c3405"),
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
    image: photo("photo-1790009678682-c2a7f1706605"),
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
    image: photo("photo-1650229068182-6931ccb389c2"),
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
    image: photo("photo-1646771032150-6243ff3aea4d"),
    source: "printables.com",
    parts: 2,
    size: "140 × 110 × 270 mm",
    hex: "#9a9ea8",
    fit: {
      ok: false,
      message: "Too tall: scale to 94% to fit.",
    },
    grams: 120,
    minutes: 420,
  },
  {
    id: "planter",
    name: "Planter with drip tray",
    image: photo("photo-1604762525953-2c80447cc4a6"),
    source: "thingiverse.com",
    parts: 2,
    size: "120 × 120 × 110 mm",
    hex: "#f4f4f1",
    fit: fits,
    grams: 95,
    minutes: 330,
  },
];

/** Models from collected orders that are no longer in Saved, so they can be reordered. */
const orderedModels: SavedModel[] = [
  {
    id: "headphone-hook",
    name: "Under-desk headphone hook",
    image: photo("photo-1644874286981-c21d8f43e2f2"),
    source: "printables.com",
    parts: 1,
    size: "70 × 40 × 55 mm",
    hex: "#9a9ea8",
    fit: fits,
    grams: 32,
    minutes: 110,
  },
  {
    id: "knight",
    name: "Miniature knight",
    image: photo("photo-1586165368502-1bad197a6461"),
    source: "thingiverse.com",
    parts: 1,
    size: "28 × 28 × 40 mm",
    hex: "#9a9ea8",
    fit: fits,
    grams: 9,
    minutes: 45,
  },
  {
    id: "tower",
    name: "Castle tower",
    image: photo("photo-1733395531812-de3356c63a51"),
    source: "printables.com",
    parts: 2,
    size: "60 × 60 × 120 mm",
    hex: "#2f4a8a",
    fit: fits,
    grams: 28,
    minutes: 110,
  },
];

/** Every model the cart can hold: Saved plus models from past orders. */
export const models = [...savedModels, ...orderedModels];

/**
 * Every maker near the customer. The first four can print the current cart.
 * areaCenter is the maker's planning area anchor (Tampines 1.3540,103.9450;
 * Simei 1.3432,103.9530; Bedok 1.3240,103.9300; Pasir Ris 1.3720,103.9490;
 * Bedok North 1.3330,103.9270; Paya Lebar 1.3180,103.8930) plus a fixed offset,
 * never an address. Distances are rounded to whole km from that point.
 */
export const owners: Owner[] = [
  {
    id: "junhao",
    name: "Jun Hao T.",
    initials: "JH",
    area: "Tampines",
    distance: "about 1 km",
    printer: "Bambu Lab P1S",
    prints: 31,
    areaCenter: { latitude: 1.358, longitude: 103.951 },
  },
  {
    id: "priya",
    name: "Priya R.",
    initials: "PR",
    area: "Simei",
    distance: "about 2 km",
    printer: "Prusa MK4",
    prints: 18,
    areaCenter: { latitude: 1.3412, longitude: 103.957 },
  },
  {
    id: "siti",
    name: "Siti N.",
    initials: "SN",
    area: "Bedok",
    distance: "about 3 km",
    printer: "Prusa MK4",
    prints: 52,
    areaCenter: { latitude: 1.327, longitude: 103.934 },
  },
  {
    id: "marcus",
    name: "Marcus L.",
    initials: "ML",
    area: "Pasir Ris",
    distance: "about 2 km",
    printer: "Creality K1",
    prints: 9,
    areaCenter: { latitude: 1.368, longitude: 103.946 },
  },
  {
    id: "weiming",
    name: "Wei Ming K.",
    initials: "WK",
    area: "Tampines",
    distance: "about 1 km",
    printer: "Bambu Lab A1",
    prints: 12,
    areaCenter: { latitude: 1.348, longitude: 103.938 },
  },
  {
    id: "daniel",
    name: "Daniel W.",
    initials: "DW",
    area: "Simei",
    distance: "about 2 km",
    printer: "Creality K1",
    prints: 14,
    areaCenter: { latitude: 1.3392, longitude: 103.96 },
  },
  {
    id: "hannah",
    name: "Hannah O.",
    initials: "HO",
    area: "Bedok",
    distance: "about 4 km",
    printer: "Bambu Lab A1 mini",
    prints: 7,
    areaCenter: { latitude: 1.322, longitude: 103.926 },
  },
  {
    id: "hafiz",
    name: "Hafiz M.",
    initials: "HM",
    area: "Bedok North",
    distance: "about 3 km",
    printer: "Prusa MK4",
    prints: 31,
    areaCenter: { latitude: 1.335, longitude: 103.924 },
  },
  {
    id: "farid",
    name: "Farid A.",
    initials: "FA",
    area: "Pasir Ris",
    distance: "about 3 km",
    printer: "Bambu Lab X1C",
    prints: 64,
    areaCenter: { latitude: 1.377, longitude: 103.955 },
  },
  {
    id: "grace",
    name: "Grace L.",
    initials: "GL",
    area: "Paya Lebar",
    distance: "about 6 km",
    printer: "Prusa XL",
    prints: 23,
    areaCenter: { latitude: 1.321, longitude: 103.897 },
  },
];

/** Makers who can print every line in the current cart. */
export const cartOwners = owners.filter((owner) =>
  ["junhao", "priya", "siti", "marcus"].includes(owner.id),
);

/** Makers nearby who can't print every line in the cart, with the reason. */
export const ineligibleOwners = [
  {
    name: "Wei Ming K.",
    initials: "WK",
    area: "Tampines",
    distance: "about 1 km",
    reason: "No PETG Charcoal",
  },
  {
    name: "Hannah O.",
    initials: "HO",
    area: "Bedok",
    distance: "about 4 km",
    reason: "Shelf too big for printer",
  },
];

export const MAX_OWNERS_FIRST_ROUND = 3;

/** Most makers a customer can choose when choosing makers again. */
export const MAX_OWNERS_AGAIN = 5;

const steps = (dates: (string | undefined)[], acceptedBy?: string) =>
  [
    "Requested",
    acceptedBy ? `Accepted by ${acceptedBy}` : "Accepted",
    "Printing",
    "Ready to collect",
    "Collected",
  ].map((label, i) => ({ label, date: dates[i] }));

/** Placeholder step that resend() swaps for "Sent to new makers". */
export const CHOOSE_AGAIN_STEP = "Choose new makers";

/** Timeline after a request expired or a maker released it. */
const chooseAgainSteps = (
  requested: string,
  ended: { label: string; date: string },
) => [
  { label: "Requested", date: requested },
  ended,
  { label: CHOOSE_AGAIN_STEP },
  { label: "Accepted" },
  { label: "Printing" },
  { label: "Ready to collect" },
  { label: "Collected" },
];

const siti1038Chat: ChatMessage[] = [
  { id: "m1", kind: "system", text: "Siti accepted your request · 5 Dec" },
  {
    id: "m2",
    kind: "theirs",
    text: `Hi ${customer.name}, I can print all three. For the knob, is the hole round or D-shaped?`,
    time: "5 Dec 13:02",
  },
  {
    id: "m3",
    kind: "mine",
    photo: photo("photo-1684770114368-6e01b4f8741a"),
    text: "D-shaped. About 6 mm across, 4.5 mm on the flat side.",
    time: "5 Dec 13:10",
  },
  {
    id: "m4",
    kind: "theirs",
    text: "Thanks. I will print a test ring first to check the fit.",
    time: "5 Dec 13:14",
  },
  { id: "m5", kind: "system", text: "Printing started · 8 Dec" },
  { id: "m6", kind: "divider", text: "3 new" },
  {
    id: "m7",
    kind: "theirs",
    photo: photo("photo-1758387836566-6a342434f5b4"),
    text: "Done. The test ring is snug on a 6 mm shaft, so the knob should fit.",
    time: "8 Dec 20:31",
  },
  {
    id: "m8",
    kind: "theirs",
    text: "The 4 cable clips and 2 caddy hooks are done too. All 7 pieces are in one bag.",
    time: "8 Dec 20:32",
  },
  { id: "m9", kind: "system", text: "Ready to collect · Tue 9 Dec, 6–9 pm" },
  {
    id: "m10",
    kind: "theirs",
    text: "Meet at the lift lobby of my block? Message me when you are near and I will come down.",
    time: "8 Dec 20:33",
  },
];

export const orders: Order[] = [
  {
    id: "mg-1052",
    code: "MG-1052",
    title: "Hex wall shelf and 2 more",
    status: "requested",
    summary: "3 models · 9 pieces · Sent to 3 makers · 18 h left",
    lines: [
      {
        modelId: "organiser",
        name: "Modular cable organiser",
        image: photo("photo-1760348213270-7cd00b8c3405"),
        material: "PLA",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "118 × 64 × 40 mm",
        qty: 1,
      },
      {
        modelId: "shelf",
        name: "Hex wall shelf",
        image: photo("photo-1790009678682-c2a7f1706605"),
        material: "PLA",
        colour: "Sand",
        hex: "#d8c3a0",
        size: "180 × 156 × 90 mm",
        qty: 2,
      },
      {
        modelId: "label",
        name: "Desk drawer label holder",
        image: photo("photo-1650229068182-6931ccb389c2"),
        material: "PETG",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "40 × 12 × 18 mm",
        qty: 6,
      },
    ],
    grams: 258,
    minutes: 910,
    round: 1,
    candidates: [
      { ownerId: "junhao", state: "waiting" },
      { ownerId: "siti", state: "declined", note: "Busy this week" },
      { ownerId: "marcus", state: "waiting" },
    ],
    sentAt: "today at 07:02",
    expiresIn: "18 h",
    expiresAt: "Thu 11 Dec, 07:02",
    maxOwners: MAX_OWNERS_AGAIN,
    timeline: steps(["10 Dec, 07:02"]),
  },
  {
    id: "mg-1049",
    code: "MG-1049",
    title: "Planter with drip tray and 2 more",
    status: "expired",
    summary: "3 models · 9 pieces · No one accepted, choose again",
    lines: [
      {
        modelId: "planter",
        name: "Planter with drip tray",
        image: photo("photo-1604762525953-2c80447cc4a6"),
        material: "PLA",
        colour: "White",
        hex: "#f4f4f1",
        size: "120 × 120 × 110 mm",
        qty: 2,
      },
      {
        modelId: "label",
        name: "Desk drawer label holder",
        image: photo("photo-1650229068182-6931ccb389c2"),
        material: "PETG",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "40 × 12 × 18 mm",
        qty: 6,
      },
      {
        modelId: "organiser",
        name: "Modular cable organiser",
        image: photo("photo-1760348213270-7cd00b8c3405"),
        material: "PLA",
        colour: "Sand",
        hex: "#d8c3a0",
        size: "118 × 64 × 40 mm",
        qty: 1,
      },
    ],
    grams: 272,
    minutes: 1010,
    round: 1,
    sentAt: "Tue 9 Dec, 06:40",
    expiredAt: "Wed 10 Dec, 06:40",
    askedBefore: ["junhao", "siti", "marcus"],
    ineligible: [{ ownerId: "weiming", reason: "No PETG Charcoal" }],
    maxOwners: MAX_OWNERS_AGAIN,
    timeline: chooseAgainSteps("9 Dec, 06:40", {
      label: "No one accepted in 24 h",
      date: "10 Dec, 06:40",
    }),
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
        image: photo("photo-1666771410140-0573b232426e"),
        material: "TPU",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "60 × 60 × 18 mm",
        qty: 4,
      },
      {
        name: "Monitor cable tray",
        image: photo("photo-1634839763121-58fcfed2a94a"),
        material: "PLA",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "160 × 40 × 30 mm",
        qty: 2,
      },
    ],
    grams: 132,
    minutes: 480,
    round: 1,
    releasedBy: "Daniel",
    releaseReason:
      "My printer's nozzle is clogged and the part won't arrive until next week.",
    releasedAt: "Tue 9 Dec, 11:20",
    askedBefore: ["daniel", "siti", "marcus"],
    ineligible: [
      { ownerId: "junhao", reason: "No TPU" },
      { ownerId: "weiming", reason: "No TPU" },
    ],
    maxOwners: MAX_OWNERS_AGAIN,
    timeline: chooseAgainSteps("7 Dec", {
      label: "Accepted by Daniel, then released",
      date: "9 Dec",
    }),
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
        image: photo("photo-1617975426095-f073792aef15"),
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
    chat: {
      state: "open",
      messages: [
        {
          id: "m1",
          kind: "system",
          text: "Jun Hao accepted your request · 7 Dec",
        },
        {
          id: "m2",
          kind: "theirs",
          text: `Hi ${customer.name}, I have PETG Charcoal loaded. Both stands should be ready by Friday.`,
          time: "7 Dec 10:12",
        },
        {
          id: "m3",
          kind: "mine",
          text: "Great, thanks. Friday evening works for me.",
          time: "7 Dec 10:20",
        },
        { id: "m4", kind: "system", text: "Printing started · 9 Dec" },
      ],
    },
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
        image: photo("photo-1784116740374-d11f491a5999"),
        material: "PETG",
        colour: "White",
        hex: "#f4f4f1",
        size: "38 × 38 × 24 mm",
        qty: 1,
      },
      {
        name: "Cable clip",
        image: photo("photo-1603539444875-76e7684265f6"),
        material: "PETG",
        colour: "White",
        hex: "#f4f4f1",
        size: "22 × 14 × 10 mm",
        qty: 4,
      },
      {
        name: "Shower caddy hook",
        image: photo("photo-1738521717525-7622d37199f6"),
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
    unread: 3,
    chat: { state: "open", messages: siti1038Chat },
    timeline: steps(["5 Dec", "5 Dec", "8 Dec", "8 Dec"], "Siti"),
  },
  {
    id: "mg-1029",
    code: "MG-1029",
    title: "Under-desk headphone hook and 2 more",
    status: "collected",
    summary: "3 models · 7 pieces · 10 Dec",
    lines: [
      {
        modelId: "headphone-hook",
        name: "Under-desk headphone hook",
        image: photo("photo-1644874286981-c21d8f43e2f2"),
        material: "PLA",
        colour: "Grey",
        hex: "#9a9ea8",
        size: "70 × 40 × 55 mm",
        qty: 1,
      },
      {
        modelId: "label",
        name: "Desk drawer label holder",
        image: photo("photo-1650229068182-6931ccb389c2"),
        material: "PETG",
        colour: "Charcoal",
        hex: "#3a3d45",
        size: "40 × 12 × 18 mm",
        qty: 4,
      },
      {
        modelId: "planter",
        name: "Planter with drip tray",
        image: photo("photo-1604762525953-2c80447cc4a6"),
        material: "PLA",
        colour: "White",
        hex: "#f4f4f1",
        size: "120 × 120 × 110 mm",
        qty: 2,
      },
    ],
    grams: 246,
    minutes: 870,
    owner: { ...owners[2], postalCode: "460512" },
    pickup: { window: "Tue 9 Dec, 6–9 pm", collectionCode: "2265" },
    collectedAt: "Wed 10 Dec, 18:45",
    chat: {
      state: "ending",
      deletesOn: "Wed 17 Dec",
      daysLeft: 7,
      messages: [
        {
          id: "m1",
          kind: "system",
          text: "Ready to collect · Tue 9 Dec, 6–9 pm",
        },
        {
          id: "m2",
          kind: "mine",
          text: "Sorry, I could not make it yesterday. Is 6:30 pm today okay?",
          time: "10 Dec 09:15",
        },
        {
          id: "m3",
          kind: "theirs",
          text: "Sure. Same place, the lift lobby.",
          time: "10 Dec 09:40",
        },
        {
          id: "m4",
          kind: "mine",
          text: "I am at the lift lobby now.",
          time: "10 Dec 18:38",
        },
        {
          id: "m5",
          kind: "system",
          text: "Siti handed over all 7 pieces · 10 Dec 18:42",
        },
        {
          id: "m6",
          kind: "system",
          text: "You marked the order collected · 10 Dec 18:45",
        },
        {
          id: "m7",
          kind: "mine",
          text: "The hook fits perfectly and the planters look great. Thanks, Siti!",
          time: "10 Dec 19:02",
        },
        {
          id: "m8",
          kind: "theirs",
          text: "Glad it worked. Enjoy the planters!",
          time: "10 Dec 19:05",
        },
      ],
    },
    timeline: steps(
      ["3 Dec", "3 Dec", "5 Dec", "9 Dec", "10 Dec, 18:45"],
      "Siti",
    ),
  },
  {
    id: "mg-1021",
    code: "MG-1021",
    title: "Miniature knights and 1 more",
    status: "collected",
    summary: "2 models · 5 pieces · 28 Nov",
    lines: [
      {
        modelId: "knight",
        name: "Miniature knight",
        image: photo("photo-1586165368502-1bad197a6461"),
        material: "PLA",
        colour: "Grey",
        hex: "#9a9ea8",
        size: "28 × 28 × 40 mm",
        qty: 4,
      },
      {
        modelId: "tower",
        name: "Castle tower",
        image: photo("photo-1733395531812-de3356c63a51"),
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
    collectedAt: "Fri 28 Nov, 17:20",
    chat: { state: "deleted", deletedOn: "Fri 5 Dec", messages: [] },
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
