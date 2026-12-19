import { BufferAttribute, BufferGeometry, Color, Vector3 } from 'three'
import { bones } from './skeleton.ts'

/** Abstandsfunktion: negativ innen, positiv außen */
export type Sdf = (x: number, y: number, z: number) => number
export type P3 = [number, number, number]

/** Weiches Vereinen zweier Formen */
export const smin = (a: number, b: number, k: number): number => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
export const union = (k: number, ...parts: Sdf[]): Sdf => (x, y, z) => {
  let d = parts[0](x, y, z)
  for (let i = 1; i < parts.length; i++) d = smin(d, parts[i](x, y, z), k)
  return d
}

/** Kegelstumpf mit runden Enden */
export const cone = (a: P3, b: P3, ra: number, rb: number, squashZ = 1): Sdf => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = (b[2] - a[2]) / squashZ
  const inv = 1 / (dx * dx + dy * dy + dz * dz)
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = (z - a[2]) / squashZ
    const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) * inv))
    const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t
    return Math.sqrt(ex * ex + ey * ey + ez * ez) - (ra + (rb - ra) * t)
  }
}

export const ellipsoid = (c: P3, r: P3): Sdf => (x, y, z) => {
  const px = (x - c[0]) / r[0], py = (y - c[1]) / r[1], pz = (z - c[2]) / r[2]
  const k0 = Math.sqrt(px * px + py * py + pz * pz)
  return (k0 - 1) * Math.min(r[0], r[1], r[2])
}

/** Querschnitte eines Rumpfs: Höhe, halbe Breite, halbe Tiefe, Versatz nach vorne */
export type Profile = [y: number, w: number, d: number, zc: number][]

export const sampleProfile = (p: Profile, y: number): [number, number, number] => {
  if (y <= p[0][0]) return [p[0][1], p[0][2], p[0][3]]
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i][0]) {
      const a = p[i - 1], b = p[i]
      let t = (y - a[0]) / (b[0] - a[0])
      t = t * t * (3 - 2 * t)
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]
    }
  }
  const l = p[p.length - 1]
  return [l[1], l[2], l[3]]
}

const POW = 2.35
export const loft = (p: Profile, grow = 0): Sdf => {
  const y0 = p[0][0], y1 = p[p.length - 1][0]
  return (x, y, z) => {
    const [w, d, zc] = sampleProfile(p, y)
    const W = w + grow, D = d + grow
    const r = Math.pow(Math.pow(Math.abs(x) / W, POW) + Math.pow(Math.abs(z - zc) / D, POW), 1 / POW)
    return Math.max((r - 1) * Math.min(W, D) * 0.95, y - y1, y0 - y)
  }
}
/** z-Wert der Vorderseite (sign 1) oder Rückseite (sign -1) des Rumpfs */
export const surfaceZ = (p: Profile, x: number, y: number, grow: number, sign: 1 | -1): number => {
  const [w, d, zc] = sampleProfile(p, y)
  const r = Math.min(0.98, Math.abs(x) / (w + grow))
  return zc + sign * (d + grow) * Math.pow(1 - Math.pow(r, POW), 1 / POW)
}

export interface PartSpec {
  sdf: Sdf
  min: P3
  max: P3
  cell: number
  /** Knochen, die diese Fläche bewegen dürfen */
  bones: number[]
  color: (x: number, y: number, z: number, out: Color) => void
}

const CORNERS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1])
const EDGES: [number, number][] = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]

/** Surface Nets: macht aus der Abstandsfunktion ein glattes Netz mit Hautgewichten */
export function meshParts(parts: PartSpec[]): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = []
  const color = new Color()

  for (const part of parts) {
    const { sdf, min, cell } = part
    const nx = Math.ceil((part.max[0] - min[0]) / cell) + 1
    const ny = Math.ceil((part.max[1] - min[1]) / cell) + 1
    const nz = Math.ceil((part.max[2] - min[2]) / cell) + 1
    const grid = new Float32Array(nx * ny * nz)
    const at = (i: number, j: number, k: number): number => i + nx * (j + ny * k)
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      grid[at(i, j, k)] = sdf(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell)
    }
    const vert = new Int32Array(nx * ny * nz).fill(-1)
    const v = new Float32Array(8)

    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let mask = 0
      for (let c = 0; c < 8; c++) {
        v[c] = grid[at(i + CORNERS[c][0], j + CORNERS[c][1], k + CORNERS[c][2])]
        if (v[c] < 0) mask |= 1 << c
      }
      if (mask === 0 || mask === 255) continue
      let x = 0, y = 0, z = 0, n = 0
      for (const [a, b] of EDGES) {
        if ((v[a] < 0) === (v[b] < 0)) continue
        const t = v[a] / (v[a] - v[b])
        x += CORNERS[a][0] + (CORNERS[b][0] - CORNERS[a][0]) * t
        y += CORNERS[a][1] + (CORNERS[b][1] - CORNERS[a][1]) * t
        z += CORNERS[a][2] + (CORNERS[b][2] - CORNERS[a][2]) * t
        n++
      }
      const px = min[0] + (i + x / n) * cell, py = min[1] + (j + y / n) * cell, pz = min[2] + (k + z / n) * cell
      vert[at(i, j, k)] = pos.length / 3
      pos.push(px, py, pz)
      const e = cell * 0.6
      let gx = sdf(px + e, py, pz) - sdf(px - e, py, pz)
      let gy = sdf(px, py + e, pz) - sdf(px, py - e, pz)
      let gz = sdf(px, py, pz + e) - sdf(px, py, pz - e)
      const gl = Math.hypot(gx, gy, gz) || 1
      gx /= gl; gy /= gl; gz /= gl
      nor.push(gx, gy, gz)
      part.color(px, py, pz, color)
      col.push(color.r, color.g, color.b)
      pushWeights(px, py, pz, part.bones, si, sw)
    }

    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = grid[at(i, j, k)] < 0
      if (s !== grid[at(i + 1, j, k)] < 0) quad(vert[at(i, j, k)], vert[at(i, j - 1, k)], vert[at(i, j - 1, k - 1)], vert[at(i, j, k - 1)], !s)
      if (s !== grid[at(i, j + 1, k)] < 0) quad(vert[at(i, j, k)], vert[at(i, j, k - 1)], vert[at(i - 1, j, k - 1)], vert[at(i - 1, j, k)], !s)
      if (s !== grid[at(i, j, k + 1)] < 0) quad(vert[at(i, j, k)], vert[at(i - 1, j, k)], vert[at(i - 1, j - 1, k)], vert[at(i, j - 1, k)], !s)
    }
  }

  function quad(a: number, b: number, c: number, d: number, flip: boolean): void {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) idx.push(a, c, b, a, d, c)
    else idx.push(a, b, c, a, c, d)
  }

  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(si), 4))
  g.setAttribute('skinWeight', new BufferAttribute(new Float32Array(sw), 4))
  g.setIndex(idx)
  return g
}

const p = new Vector3(), ab = new Vector3(), q = new Vector3()
function pushWeights(x: number, y: number, z: number, list: number[], si: number[], sw: number[]): void {
  const best: [number, number][] = []
  for (const b of list) {
    const d = bones[b]
    // Die andere Körperseite zieht nicht mit, sonst spannt Stoff zwischen den Beinen
    if (d.pos.x * x < 0 && Math.abs(x) > 0.012 && Math.abs(d.pos.x) > 0.05) continue
    p.set(x, y, z)
    ab.copy(d.end).sub(d.pos)
    const t = Math.min(1, Math.max(0, q.copy(p).sub(d.pos).dot(ab) / ab.lengthSq()))
    q.copy(d.pos).addScaledVector(ab, t)
    const rel = Math.max(0.15, p.distanceTo(q) / d.radius)
    best.push([b, Math.pow(1 / rel, 6)])
  }
  best.sort((m, n) => n[1] - m[1])
  let sum = 0
  for (let i = 0; i < 4; i++) sum += best[i]?.[1] ?? 0
  for (let i = 0; i < 4; i++) {
    si.push(best[i]?.[0] ?? 0)
    sw.push((best[i]?.[1] ?? 0) / sum)
  }
}
