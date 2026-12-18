import { strFromU8, unzipSync } from "fflate";
import type { Mesh } from "./mesh";

/** 3MF units, as mm per unit. The default is millimetre. */
const UNIT_MM: Record<string, number> = {
  micron: 0.001,
  millimeter: 1,
  centimeter: 10,
  inch: 25.4,
  foot: 304.8,
  meter: 1000,
};

/** 3MF affine transform: 12 numbers, rows of a 4 × 3 matrix. */
type Matrix = number[];
const IDENTITY: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

const apply = (m: Matrix, x: number, y: number, z: number) =>
  [
    x * m[0] + y * m[3] + z * m[6] + m[9],
    x * m[1] + y * m[4] + z * m[7] + m[10],
    x * m[2] + y * m[5] + z * m[8] + m[11],
  ] as const;

/** `first` then `then`. */
const compose = (first: Matrix, then: Matrix): Matrix => {
  const out: number[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      out.push(
        first[r * 3] * then[c] +
          first[r * 3 + 1] * then[3 + c] +
          first[r * 3 + 2] * then[6 + c] +
          (r === 3 ? then[9 + c] : 0),
      );
    }
  }
  return out;
};

const attrs = (tag: string) => {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:]+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
};

const matrix = (value?: string): Matrix => {
  const n = value?.trim().split(/\s+/).map(Number);
  return n?.length === 12 && n.every(Number.isFinite) ? n : IDENTITY;
};

type Part =
  | { kind: "mesh"; positions: number[]; triangles: number[] }
  | {
      kind: "components";
      refs: { path?: string; id: string; transform: Matrix }[];
    };

/** Objects in one .model file, by id. */
function parseModel(xml: string) {
  const objects = new Map<string, Part>();
  for (const o of xml.matchAll(/<object\b([^>]*)>([\s\S]*?)<\/object>/g)) {
    const id = attrs(o[1]).id;
    const body = o[2];
    if (!id) continue;
    if (body.includes("<mesh")) {
      const positions: number[] = [];
      for (const v of body.matchAll(/<vertex\b([^>]*)\/?>/g)) {
        const a = attrs(v[1]);
        positions.push(Number(a.x), Number(a.y), Number(a.z));
      }
      const triangles: number[] = [];
      for (const t of body.matchAll(/<triangle\b([^>]*)\/?>/g)) {
        const a = attrs(t[1]);
        triangles.push(Number(a.v1), Number(a.v2), Number(a.v3));
      }
      objects.set(id, { kind: "mesh", positions, triangles });
    } else {
      const refs = [...body.matchAll(/<component\b([^>]*)\/?>/g)].map((c) => {
        const a = attrs(c[1]);
        return {
          path: a["p:path"],
          id: a.objectid ?? "",
          transform: matrix(a.transform),
        };
      });
      objects.set(id, { kind: "components", refs });
    }
  }
  return objects;
}

/**
 * 3MF is a zip of XML. Reads every object placed on the build plate, with its
 * position and scale, including objects kept in separate files (Bambu Studio
 * and PrusaSlicer projects do this).
 */
export function read3mf(bytes: Uint8Array): Mesh {
  const files = unzipSync(bytes, {
    filter: (f) => f.name.toLowerCase().endsWith(".model"),
  });
  const names = Object.keys(files);
  const root = names.find((n) => /(^|\/)3dmodel\.model$/i.test(n)) ?? names[0];
  if (!root) return { positions: [], triangles: [] };

  const models = new Map<string, Map<string, Part>>();
  const model = (path: string) => {
    let parsed = models.get(path);
    if (!parsed) {
      const data = files[path];
      parsed = data ? parseModel(strFromU8(data)) : new Map();
      models.set(path, parsed);
    }
    return parsed;
  };

  const rootXml = strFromU8(files[root]);
  const unit = /<model\b[^>]*\bunit="([^"]+)"/.exec(rootXml)?.[1];
  const scale = UNIT_MM[unit ?? "millimeter"] ?? 1;
  const toMm: Matrix = [scale, 0, 0, 0, scale, 0, 0, 0, scale, 0, 0, 0];

  const positions: number[] = [];
  const triangles: number[] = [];
  const place = (path: string, id: string, m: Matrix, depth: number) => {
    const part = model(path).get(id);
    if (!part || depth > 16) return;
    if (part.kind === "mesh") {
      const offset = positions.length / 3;
      for (let i = 0; i < part.positions.length; i += 3) {
        positions.push(
          ...apply(
            m,
            part.positions[i],
            part.positions[i + 1],
            part.positions[i + 2],
          ),
        );
      }
      for (const t of part.triangles) triangles.push(t + offset);
      return;
    }
    for (const ref of part.refs) {
      const next = ref.path ? ref.path.replace(/^\//, "") : path;
      place(next, ref.id, compose(ref.transform, m), depth + 1);
    }
  };

  const items = [...rootXml.matchAll(/<item\b([^>]*)\/?>/g)].map((i) =>
    attrs(i[1]),
  );
  if (items.length > 0) {
    for (const item of items) {
      const path = item["p:path"]?.replace(/^\//, "") ?? root;
      place(
        path,
        item.objectid ?? "",
        compose(matrix(item.transform), toMm),
        0,
      );
    }
  } else {
    for (const id of model(root).keys()) place(root, id, toMm, 0);
  }
  return { positions, triangles };
}
