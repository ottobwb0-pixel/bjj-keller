import { Quaternion, Vector3 } from 'three'
import { B, bones } from './skeleton.ts'

/*
 * Vereinfachte Körper aus Kapseln. Rumpf gegen Rumpf schiebt die Figuren auseinander,
 * Arme und Beine weichen aus, indem Ellbogen und Knie um ihre Achse schwenken.
 */

interface CapsuleDef { a: number; oa: Vector3; b: number; ob: Vector3; r: number }
const def = (a: string, pa: number[], b: string, pb: number[], r: number): CapsuleDef => ({
  a: B[a], oa: new Vector3(...(pa as [number, number, number])).sub(bones[B[a]].pos),
  b: B[b], ob: new Vector3(...(pb as [number, number, number])).sub(bones[B[b]].pos), r,
})
const joint = (a: string, b: string, r: number): CapsuleDef => ({ a: B[a], oa: new Vector3(), b: B[b], ob: new Vector3(), r })

export const capsules: CapsuleDef[] = [
  def('pelvis', [0.07, 0.93, -0.005], 'spine3', [0.075, 1.35, 0], 0.105),
  def('pelvis', [-0.07, 0.93, -0.005], 'spine3', [-0.075, 1.35, 0], 0.105),
  def('spine3', [0.14, 1.41, -0.01], 'spine3', [-0.14, 1.41, -0.01], 0.085),
  def('head', [0, 1.63, 0.015], 'head', [0, 1.69, 0], 0.096),
  joint('thighL', 'shinL', 0.078), joint('thighR', 'shinR', 0.078),
  joint('shinL', 'footL', 0.052), joint('shinR', 'footR', 0.052),
  joint('upperL', 'foreL', 0.052), joint('upperR', 'foreR', 0.052),
  joint('foreL', 'handL', 0.042), joint('foreR', 'handR', 0.042),
  joint('footL', 'toeL', 0.034), joint('footR', 'toeR', 0.034),
]
export const TRUNK = 4
export const COUNT = capsules.length

/** Weltkoordinaten aller Kapseln einer Figur: je 6 Zahlen */
export class Body {
  readonly p = new Float64Array(COUNT * 6)
  private readonly v = new Vector3()

  update(from: number, to: number, wp: Vector3[], wq: Quaternion[]): void {
    for (let i = from; i < to; i++) {
      const c = capsules[i], o = i * 6
      this.v.copy(c.oa).applyQuaternion(wq[c.a]).add(wp[c.a])
      this.p[o] = this.v.x; this.p[o + 1] = this.v.y; this.p[o + 2] = this.v.z
      this.v.copy(c.ob).applyQuaternion(wq[c.b]).add(wp[c.b])
      this.p[o + 3] = this.v.x; this.p[o + 4] = this.v.y; this.p[o + 5] = this.v.z
    }
  }
}

/** Ergebnis der letzten Abstandsrechnung: Richtung von B nach A */
export const hit = { x: 0, y: 0, z: 0, d: 0 }
const clamp = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n)

/** Kürzester Abstand zweier Strecken. p: 6 Zahlen ab Stelle i */
export function segments(p: ArrayLike<number>, i: number, q: ArrayLike<number>, j: number): number {
  const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2]
  const vx = q[j + 3] - q[j], vy = q[j + 4] - q[j + 1], vz = q[j + 5] - q[j + 2]
  const wx = p[i] - q[j], wy = p[i + 1] - q[j + 1], wz = p[i + 2] - q[j + 2]
  const a = ux * ux + uy * uy + uz * uz, e = vx * vx + vy * vy + vz * vz, f = vx * wx + vy * wy + vz * wz
  let s = 0, t = 0
  if (a < 1e-9) t = e < 1e-9 ? 0 : clamp(f / e)
  else {
    const c = ux * wx + uy * wy + uz * wz
    if (e < 1e-9) s = clamp(-c / a)
    else {
      const b = ux * vx + uy * vy + uz * vz, den = a * e - b * b
      s = den > 1e-9 ? clamp((b * f - c * e) / den) : 0.5
      t = (b * s + f) / e
      if (t < 0) { t = 0; s = clamp(-c / a) } else if (t > 1) { t = 1; s = clamp((b - c) / a) }
    }
  }
  hit.x = wx + ux * s - vx * t; hit.y = wy + uy * s - vy * t; hit.z = wz + uz * s - vz * t
  hit.d = Math.hypot(hit.x, hit.y, hit.z)
  return hit.d
}

/** Wie tief Rümpfe und Köpfe ineinander stecken. Schiebt a und b auseinander. */
export function separate(a: Body, b: Body, pushA: Vector3, pushB: Vector3): void {
  const SLOP = 0.012
  for (let round = 0; round < 5; round++) {
    let moved = false
    for (let i = 0; i < TRUNK; i++) for (let j = 0; j < TRUNK; j++) {
      const depth = capsules[i].r + capsules[j].r - SLOP - segments(a.p, i * 6, b.p, j * 6)
      if (depth <= 0) continue
      moved = true
      const l = hit.d || 1
      const nx = hit.d ? hit.x / l : 0, ny = hit.d ? hit.y / l : 1, nz = hit.z / l
      // Wer oben ist, weicht nach oben aus, der Untere liegt schon auf der Matte
      const share = ny > 0.35 ? 1 : ny < -0.35 ? 0 : 0.5
      shift(a, pushA, nx * depth * share, ny * depth * share, nz * depth * share)
      shift(b, pushB, -nx * depth * (1 - share), -ny * depth * (1 - share), -nz * depth * (1 - share))
    }
    if (floor(a, pushA)) moved = true
    if (floor(b, pushB)) moved = true
    if (!moved) return
  }
}

function floor(b: Body, push: Vector3): boolean {
  let low = 0
  for (let i = 0; i < TRUNK; i++) low = Math.max(low, capsules[i].r - 0.004 - Math.min(b.p[i * 6 + 1], b.p[i * 6 + 4]))
  if (low <= 1e-4) return false
  shift(b, push, 0, low, 0)
  return true
}

function shift(b: Body, push: Vector3, x: number, y: number, z: number): void {
  push.x += x; push.y += y; push.z += z
  for (let i = 0; i < TRUNK * 6; i += 3) { b.p[i] += x; b.p[i + 1] += y; b.p[i + 2] += z }
}

const limb = new Float64Array(12)
/** Wie stark ein Arm oder Bein mit dieser Gelenkstellung im Partner oder im Boden steckt */
export function limbCost(s: Vector3, k: Vector3, e: Vector3, r: number, other: Body, upTo: number): number {
  limb[0] = s.x; limb[1] = s.y; limb[2] = s.z; limb[3] = limb[6] = k.x; limb[4] = limb[7] = k.y; limb[5] = limb[8] = k.z
  limb[9] = e.x; limb[10] = e.y; limb[11] = e.z
  let cost = Math.max(0, r - k.y) * 3
  for (let i = 0; i < upTo; i++) {
    const rr = capsules[i].r + r
    const d1 = rr - segments(limb, 0, other.p, i * 6)
    if (d1 > 0) cost += d1 * d1 * 12 + d1
    const d2 = rr - 0.012 - segments(limb, 6, other.p, i * 6)
    if (d2 > 0) cost += d2 * d2 * 12 + d2
  }
  return cost
}

/** Tiefste Durchdringung zwischen zwei Figuren, für Tests */
export function deepest(a: Body, b: Body): { depth: number; i: number; j: number } {
  const out = { depth: 0, i: 0, j: 0 }
  for (let i = 0; i < COUNT; i++) for (let j = 0; j < COUNT; j++) {
    const d = capsules[i].r + capsules[j].r - segments(a.p, i * 6, b.p, j * 6)
    if (d > out.depth) { out.depth = d; out.i = i; out.j = j }
  }
  return out
}

const point = new Float64Array(6)
/** Abstand eines Punkts zur Oberfläche einer Figur, negativ im Körper */
export function clearance(b: Body, x: number, y: number, z: number): number {
  point[0] = point[3] = x; point[1] = point[4] = y; point[2] = point[5] = z
  let min = 9
  for (let i = 0; i < COUNT; i++) min = Math.min(min, segments(point, 0, b.p, i * 6) - capsules[i].r)
  return min
}
