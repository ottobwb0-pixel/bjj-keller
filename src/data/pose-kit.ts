import type { FighterPose, FootSpec, HandSpec, PairPose, Vec3 } from './types.ts'

/*
 * Bausteine für Paar-Posen. Koordinaten je Figur: +x = eigene linke Seite, +y = oben, +z = Blickrichtung.
 * Meter und Grad. In Rückenlage (Vorbeugen -90) zeigt der Kopf nach -z, die Füße nach +z.
 */

export const hand = (ref: HandSpec['ref'], at: Vec3 = [0, 0, 0], pole: Vec3 = [0, -1, -0.2], curl = 0.6, palm?: Vec3): HandSpec => ({ ref, at, pole, curl, palm })
/** Standfuß: Punkt auf der Matte */
export const foot = (x: number, z: number, out: number, y = 0, heel = 0, pole?: Vec3): FootSpec => ({ at: [x, y, z], out, heel, pole })
/** Freier Fuß im Bodenkampf: Knöchelpunkt, dazu ungefähr das Knie */
export const leg = (at: Vec3, knee?: Vec3, flex = 25, ref: FootSpec['ref'] = 'root'): FootSpec => ({ at, out: 10, free: true, knee, flex, ref })

export type Change = Partial<Omit<FighterPose, 'hands' | 'feet'>> & { L?: HandSpec; R?: HandSpec; fL?: FootSpec; fR?: FootSpec }
export const mod = (base: FighterPose, c: Change): FighterPose => ({
  root: c.root ?? base.root, pelvis: c.pelvis ?? base.pelvis, pelvisRot: c.pelvisRot ?? base.pelvisRot, spine: c.spine ?? base.spine, neck: c.neck ?? base.neck,
  hands: { L: c.L ?? base.hands.L, R: c.R ?? base.hands.R },
  feet: { L: c.fL ?? base.feet.L, R: c.fR ?? base.feet.R },
})

/** Rollen tauschen: Aus "Spieler unten" wird "Spieler oben" */
export function swap(p: PairPose): PairPose {
  const [x, z, yaw] = p.opponent.root
  const a = (yaw * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return {
    player: { ...p.opponent, root: [0, 0, 0] },
    opponent: { ...p.player, root: [-x * c + z * s, -x * s - z * c, -yaw] },
  }
}
export const pair = (player: FighterPose, opponent: FighterPose, root: Vec3): PairPose => ({ player, opponent: { ...opponent, root } })
export const tweak = (p: PairPose, player: Change, opponent: Change = {}): PairPose => ({ player: mod(p.player, player), opponent: mod(p.opponent, opponent) })

const chest = (x: number, y: number, z: number, curl = 0.35): HandSpec => hand('chest', [x, y, z], [Math.sign(x) * 0.6, -1, -0.2], curl, [-Math.sign(x) * 0.5, 0, 0.6])

/** Rückenlage, Füße aufgestellt */
export const supine: FighterPose = {
  root: [0, 0, 0], pelvis: [0, 0.13, 0], pelvisRot: [-90, 0, 0], spine: [12, 0, 0], neck: [16, 0, 0],
  hands: { L: chest(0.14, 0, 0.26), R: chest(-0.14, 0, 0.26) },
  feet: { L: leg([0.19, 0.08, 0.4], [0.2, 0.5, 0.25], 8), R: leg([-0.19, 0.08, 0.4], [-0.2, 0.5, 0.25], 8) },
}
/** Auf den Knien, Gesäß nah an den Fersen */
export const kneel: FighterPose = {
  root: [0, 0, 0], pelvis: [0, 0.38, 0], pelvisRot: [8, 0, 0], spine: [12, 0, 0], neck: [-8, 0, 0],
  hands: { L: chest(0.16, -0.05, 0.28), R: chest(-0.16, -0.05, 0.28) },
  feet: { L: leg([0.15, 0.06, -0.2], [0.28, 0.07, 0.24], 55), R: leg([-0.15, 0.06, -0.2], [-0.28, 0.07, 0.24], 55) },
}
/** Sitzend, Beine angewinkelt */
export const seated: FighterPose = {
  root: [0, 0, 0], pelvis: [0, 0.13, 0], pelvisRot: [-14, 0, 0], spine: [40, 0, 0], neck: [-14, 0, 0],
  hands: { L: chest(0.16, -0.05, 0.3), R: chest(-0.16, -0.05, 0.3) },
  feet: { L: leg([0.16, 0.08, 0.4], [0.32, 0.36, 0.26], 15), R: leg([-0.16, 0.08, 0.4], [-0.32, 0.36, 0.26], 15) },
}
/** Vierfüßler mit Brust nach unten, für Side Control und Druck von oben */
export const prone: FighterPose = {
  root: [0, 0, 0], pelvis: [0, 0.32, 0], pelvisRot: [74, 0, 0], spine: [6, 0, 0], neck: [-18, 0, 0],
  hands: { L: hand('root', [0.26, 0.03, 0.6], [1, 0, -0.5], 0.1, [0, -1, 0]), R: hand('root', [-0.26, 0.03, 0.6], [-1, 0, -0.5], 0.1, [0, -1, 0]) },
  feet: { L: leg([0.24, 0.07, -0.36], [0.28, 0.07, 0.04], 50), R: leg([-0.24, 0.07, -0.36], [-0.28, 0.07, 0.04], 50) },
}
export const turtle: FighterPose = {
  root: [0, 0, 0], pelvis: [0, 0.36, 0], pelvisRot: [82, 0, 0], spine: [34, 0, 0], neck: [26, 0, 0],
  hands: { L: hand('root', [0.12, 0.05, 0.52], [0.5, -1, -0.6], 0.7, [-1, 0, 0]), R: hand('root', [-0.12, 0.05, 0.52], [-0.5, -1, -0.6], 0.7, [1, 0, 0]) },
  feet: { L: leg([0.15, 0.06, -0.2], [0.17, 0.07, 0.2], 55), R: leg([-0.15, 0.06, -0.2], [-0.17, 0.07, 0.2], 55) },
}
/** Links und rechts spiegeln, z. B. für die andere Seite eines Armhebels */
export function mirror(p: PairPose): PairPose {
  const name = (r: string): string => r.replace(/[LR]$/, (c) => (c === 'L' ? 'R' : 'L'))
  const v = (a: Vec3): Vec3 => [-a[0], a[1], a[2]]
  const turn = (a: Vec3): Vec3 => [a[0], -a[1], -a[2]]
  const h = (s: HandSpec): HandSpec => ({ ...s, ref: name(s.ref) as HandSpec['ref'], at: v(s.at), pole: v(s.pole), palm: s.palm && v(s.palm) })
  const f = (s: FootSpec): FootSpec => ({ ...s, ref: s.ref && (name(s.ref) as FootSpec['ref']), at: v(s.at), pole: s.pole && v(s.pole), knee: s.knee && v(s.knee) })
  const one = (q: FighterPose): FighterPose => ({
    root: [-q.root[0], q.root[1], -q.root[2]], pelvis: v(q.pelvis),
    pelvisRot: [q.pelvisRot[0], -q.pelvisRot[1], -q.pelvisRot[2], -(q.pelvisRot[3] ?? 0)], spine: turn(q.spine), neck: turn(q.neck),
    hands: { L: h(q.hands.R), R: h(q.hands.L) }, feet: { L: f(q.feet.R), R: f(q.feet.L) },
  })
  return { player: one(p.player), opponent: one(p.opponent) }
}
/** Hand flach auf der Matte */
export const post = (x: number, z: number, y = 0.03): HandSpec => hand('root', [x, y, z], [Math.sign(x), 0.2, -0.4], 0.05, [0, -1, 0])
