import { strFromU8 } from "fflate";
import type { Mesh } from "./mesh";

/** Wavefront OBJ. No units in the format; mm is assumed. */
export function readObj(bytes: Uint8Array): Mesh {
  const positions: number[] = [];
  const triangles: number[] = [];
  for (const raw of strFromU8(bytes).split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("v ")) {
      const [, x, y, z] = line.split(/\s+/);
      positions.push(Number(x), Number(y), Number(z));
    } else if (line.startsWith("f ")) {
      const count = positions.length / 3;
      // "f 1/2/3 4/5/6 ..."; negative numbers count back from the last point.
      const corners = line
        .split(/\s+/)
        .slice(1)
        .map((token) => {
          const n = Number.parseInt(token.split("/")[0] ?? "", 10);
          return n < 0 ? count + n : n - 1;
        });
      // Faces with more than 3 corners become a fan of triangles.
      for (let i = 1; i + 1 < corners.length; i++) {
        triangles.push(corners[0] ?? 0, corners[i] ?? 0, corners[i + 1] ?? 0);
      }
    }
  }
  return { positions, triangles };
}
