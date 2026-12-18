/**
 * What every format reader returns: points in mm (x, y, z triples) and
 * triangles as indexes into those points (a, b, c triples). Points that are
 * the same place share one index, so the checks can see which edges meet.
 */
export type Mesh = { positions: number[]; triangles: number[] };

/**
 * Builds a mesh from loose triangles (STL stores each corner again), joining
 * corners that sit in the same place to within 0.0001 mm.
 */
export class MeshBuilder {
  readonly positions: number[] = [];
  readonly triangles: number[] = [];
  private readonly index = new Map<string, number>();

  point(x: number, y: number, z: number) {
    const key = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let i = this.index.get(key);
    if (i === undefined) {
      i = this.positions.length / 3;
      this.index.set(key, i);
      this.positions.push(x, y, z);
    }
    return i;
  }

  mesh(): Mesh {
    return { positions: this.positions, triangles: this.triangles };
  }
}
