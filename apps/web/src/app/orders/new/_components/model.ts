import type { ModelFile } from "@web/lib/data/types";

/**
 * Client-side stand-ins for what the API will do when a model is uploaded:
 * store the file, measure it and check it against printers nearby. Swap these
 * for real upload and check calls once the API exists.
 */

export const ACCEPTED_EXTENSIONS = ["stl", "3mf", "obj"] as const;
export const ACCEPT_ATTR = ".stl,.3mf,.obj";
export const MAX_FILE_BYTES = 100 * 1_000_000;

/** Largest build volume among owners near the customer. Not in the data layer yet. */
export const LARGEST_PRINTER_MM = 256;

/** Placeholder estimates per piece, matching what createOrder stores today. */
export const GRAMS_EACH = 46;
export const MINUTES_EACH = 200;

const LINK_HOSTS = ["printables.com", "thingiverse.com", "makerworld.com"];

/** Uploaded and checked, or still needs the customer to act. */
export type ModelState =
  | { kind: "empty" }
  | { kind: "wrong-type"; name: string }
  | { kind: "too-large"; name: string; sizeBytes: number }
  | { kind: "uploading"; file: ModelFile; progress: number }
  | { kind: "checking"; file: ModelFile }
  | { kind: "too-big"; file: ModelFile }
  | { kind: "has-holes"; file: ModelFile; holes: number }
  | { kind: "ready"; file: ModelFile; scaledPercent?: number };

export function extensionOf(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function isAcceptedFile(name: string) {
  return (ACCEPTED_EXTENSIONS as readonly string[]).includes(extensionOf(name));
}

/** Fake measurement: a name containing "big" demos the too-big state. */
export function fakeDimensions(name: string): [number, number, number] {
  return name.toLowerCase().includes("big") ? [310, 120, 80] : [82, 64, 96];
}

/** Result of the (fake) model check. A name containing "holes" demos that state. */
export function checkModel(file: ModelFile): ModelState {
  if (Math.max(...file.dimensionsMm) > LARGEST_PRINTER_MM)
    return { kind: "too-big", file };
  if (file.name.toLowerCase().includes("holes"))
    return { kind: "has-holes", file, holes: 3 };
  return { kind: "ready", file };
}

/** Largest whole percentage that fits the biggest printer nearby. */
export function fitPercent(file: ModelFile) {
  return Math.floor(
    (LARGEST_PRINTER_MM / Math.max(...file.dimensionsMm)) * 100,
  );
}

export function scaleFile(file: ModelFile, percent: number): ModelFile {
  const [w, d, h] = file.dimensionsMm.map((v) =>
    Math.round((v * percent) / 100),
  );
  return { ...file, dimensionsMm: [w, d, h] };
}

/** "phone-stand-v2.stl" → "Phone stand v2" */
export function titleFromFileName(name: string) {
  const base = name
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "";
}

/** A model file for a public model page, or null if we can't use the link. */
export function fileFromLink(value: string): ModelFile | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./, "");
  if (!LINK_HOSTS.includes(host)) return null;
  const segments = url.pathname.split("/").filter(Boolean);
  const slug = segments.at(-1);
  if (!slug) return null;
  const name = `${decodeURIComponent(slug).replace(/^\d+-/, "")}.stl`;
  return {
    name,
    sizeBytes: 2_400_000,
    dimensionsMm: fakeDimensions(name),
  };
}
