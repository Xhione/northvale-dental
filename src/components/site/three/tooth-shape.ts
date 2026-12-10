// The tooth is described as a signed distance function (SDF): for any point it returns
// the distance to the tooth surface (negative inside). Marching cubes turns it into a mesh.
// Shape: a stylized "icon" tooth, like a crystal award: two round lobes on top, a soft waist,
// two thick roots with rounded tips and a smooth arch between them. Slightly flattened front to back.

type V3 = [number, number, number];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.sqrt(dot(a, a));

// Smooth minimum: blends two shapes together with a soft "weld" of size k.
export function smin(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
// Smooth subtraction: carves shape b out of shape a with soft edges.
const ssub = (a: number, b: number, k: number) => -smin(-a, b, k);

function ellipsoid(p: V3, r: V3) {
  const k0 = len([p[0] / r[0], p[1] / r[1], p[2] / r[2]]);
  const k1 = len([p[0] / (r[0] * r[0]), p[1] / (r[1] * r[1]), p[2] / (r[2] * r[2])]);
  return (k0 * (k0 - 1)) / k1;
}

// Cone with rounded ends from a (radius r1) to b (radius r2). By Inigo Quilez.
function roundCone(p: V3, a: V3, b: V3, r1: number, r2: number) {
  const ba = sub(b, a);
  const l2 = dot(ba, ba);
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pa = sub(p, a);
  const y = dot(pa, ba);
  const z = y - l2;
  const q: V3 = [pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y];
  const x2 = dot(q, q);
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

const DEPTH = 0.78; // < 1 makes the tooth thinner front to back

export function toothSdf(point: V3): number {
  const x = Math.abs(point[0]); // the tooth is symmetric left/right
  const p: V3 = [x, point[1], point[2] / DEPTH];

  // Crown body
  let d = ellipsoid(sub(p, [0, 0.3, 0]), [0.66, 0.42, 0.5]);
  // Two round lobes on top
  d = smin(d, ellipsoid(sub(p, [0.31, 0.55, 0]), [0.36, 0.34, 0.46]), 0.14);
  // Soft dip between the lobes
  d = ssub(d, ellipsoid(sub(p, [0, 0.9, 0]), [0.17, 0.24, 0.9]), 0.12);
  // Root, slightly turned inwards at the tip
  d = smin(d, roundCone(p, [0.36, 0.05, 0], [0.37, -0.45, 0], 0.32, 0.21), 0.2);
  d = smin(d, roundCone(p, [0.37, -0.45, 0], [0.31, -0.86, 0], 0.21, 0.12), 0.14);
  // Arch between the roots
  d = ssub(d, ellipsoid(sub(p, [0, -0.72, 0]), [0.17, 0.5, 0.9]), 0.18);

  return d * DEPTH;
}

// Fills a marching-cubes field (size³ values, coordinates -1..1). Inside = positive.
export function fillToothField(field: Float32Array, size: number, scale = 1.18) {
  const half = size / 2;
  for (let z = 0; z < size; z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const p: V3 = [((x - half) / half) * scale, ((y - half) / half) * scale + 0.04, ((z - half) / half) * scale];
        field[z * size * size + y * size + x] = -toothSdf(p);
      }
    }
  }
}
