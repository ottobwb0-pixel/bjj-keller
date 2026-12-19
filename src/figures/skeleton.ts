import { Vector3 } from 'three'
import type { AnchorId } from '../data/types.ts'

/*
 * Ruhepose: A-Haltung, Blick nach +z, linke Seite +x, 1,78 m groß.
 * Alle Knochen haben in der Ruhepose die Drehung 0. Dadurch sind Ruhekoordinaten
 * gleichzeitig lokale Koordinaten (minus Gelenkposition).
 */

export interface BoneDef {
  name: string
  parent: number
  /** Gelenk in Ruhepose */
  pos: Vector3
  /** Ende des Knochens, für Hautgewichte */
  end: Vector3
  /** Ungefähre Körperdicke, für Hautgewichte */
  radius: number
}

const defs: BoneDef[] = []
const index: Record<string, number> = {}

const add = (name: string, parent: string | null, pos: number[], end: number[], radius: number): void => {
  index[name] = defs.length
  defs.push({
    name,
    parent: parent === null ? -1 : index[parent],
    pos: new Vector3(...(pos as [number, number, number])),
    end: new Vector3(...(end as [number, number, number])),
    radius,
  })
}

add('pelvis', null, [0, 0.96, 0], [0, 0.93, 0], 0.15)
add('spine1', 'pelvis', [0, 1.05, -0.005], [0, 1.14, -0.01], 0.14)
add('spine2', 'spine1', [0, 1.17, -0.01], [0, 1.27, -0.01], 0.14)
add('spine3', 'spine2', [0, 1.3, -0.01], [0, 1.42, -0.01], 0.15)
add('neck', 'spine3', [0, 1.48, -0.02], [0, 1.56, -0.005], 0.06)
add('head', 'neck', [0, 1.58, 0], [0, 1.7, 0.01], 0.09)

export const FOOT_X = 0.2
export const UPPER = 0.29
export const FORE = 0.255
const ARM = { x: Math.cos((50 * Math.PI) / 180), y: -Math.sin((50 * Math.PI) / 180) }

for (const [side, s] of [['L', 1], ['R', -1]] as const) {
  const sh = [0.18 * s, 1.425, -0.012]
  const el = [sh[0] + ARM.x * UPPER * s, sh[1] + ARM.y * UPPER, -0.012]
  const wr = [el[0] + ARM.x * FORE * s, el[1] + ARM.y * FORE, -0.012]
  const kn = [wr[0] + ARM.x * 0.088 * s, wr[1] + ARM.y * 0.088, -0.012]
  const md = [wr[0] + ARM.x * 0.126 * s, wr[1] + ARM.y * 0.126, -0.012]
  const tp = [wr[0] + ARM.x * 0.17 * s, wr[1] + ARM.y * 0.17, -0.012]
  add(`clav${side}`, 'spine3', [0.03 * s, 1.43, 0], [0.16 * s, 1.43, -0.01], 0.075)
  add(`upper${side}`, `clav${side}`, sh, el, 0.062)
  add(`fore${side}`, `upper${side}`, el, wr, 0.05)
  add(`hand${side}`, `fore${side}`, wr, kn, 0.035)
  add(`fing${side}`, `hand${side}`, kn, md, 0.022)
  add(`tip${side}`, `fing${side}`, md, tp, 0.022)
}
for (const [side, s] of [['L', 1], ['R', -1]] as const) {
  add(`thigh${side}`, 'pelvis', [0.092 * s, 0.915, 0], [0.148 * s, 0.5, 0.004], 0.09)
  add(`shin${side}`, `thigh${side}`, [0.15 * s, 0.489, 0.004], [FOOT_X * s, 0.1, -0.012], 0.06)
  add(`foot${side}`, `shin${side}`, [FOOT_X * s, 0.085, -0.014], [(FOOT_X + 0.008) * s, 0.035, 0.1], 0.045)
  add(`toe${side}`, `foot${side}`, [(FOOT_X + 0.008) * s, 0.03, 0.115], [(FOOT_X + 0.01) * s, 0.02, 0.18], 0.03)
}

export const bones: readonly BoneDef[] = defs
export const B = index as Readonly<Record<string, number>>

/** Höhe des Sprunggelenks über der Sohle */
export const ANKLE = 0.085

interface Anchor { bone: number; offset: Vector3 }
const anchor = (bone: string, p: [number, number, number]): Anchor => ({
  bone: index[bone],
  offset: new Vector3(...p).sub(defs[index[bone]].pos),
})
/** t: Anteil der Länge, out: Außenseite, under: Ellbogenseite (in Ruhe hinten) */
const onArm = (bone: string, t: number, out: number, under: number): Anchor => {
  const d = defs[index[bone]]
  const dir = d.end.clone().sub(d.pos)
  const normal = new Vector3(dir.y, -dir.x, 0).normalize()
  if (normal.y < 0) normal.negate()
  return { bone: index[bone], offset: dir.multiplyScalar(t).addScaledVector(normal, out).add(new Vector3(0, 0, -under)) }
}

export const anchors: Record<AnchorId, Anchor> = {
  collarL: anchor('spine3', [0.065, 1.345, 0.125]),
  collarR: anchor('spine3', [-0.065, 1.345, 0.125]),
  nape: anchor('neck', [0, 1.5, -0.075]),
  sleeveL: onArm('foreL', 0.1, 0.03, 0.05),
  sleeveR: onArm('foreR', 0.1, 0.03, 0.05),
  wristL: onArm('foreL', 0.86, 0.02, 0.02),
  wristR: onArm('foreR', 0.86, 0.02, 0.02),
  tricepL: onArm('upperL', 0.75, 0.02, 0.055),
  tricepR: onArm('upperR', 0.75, 0.02, 0.055),
  bicepL: onArm('upperL', 0.6, 0.02, -0.06),
  bicepR: onArm('upperR', 0.6, 0.02, -0.06),
  scapL: anchor('spine3', [0.085, 1.33, -0.145]),
  scapR: anchor('spine3', [-0.085, 1.33, -0.145]),
  lowBack: anchor('spine1', [0, 1.08, -0.15]),
  lowBackL: anchor('spine1', [0.06, 1.07, -0.15]),
  lowBackR: anchor('spine1', [-0.06, 1.07, -0.15]),
  bellyL: anchor('spine1', [0.06, 1.1, 0.135]),
  bellyR: anchor('spine1', [-0.06, 1.1, 0.135]),
  shoulderL: anchor('spine3', [0.14, 1.46, 0.03]),
  shoulderR: anchor('spine3', [-0.14, 1.46, 0.03]),
  head: anchor('head', [0, 1.78, -0.03]),
  headL: anchor('head', [0.085, 1.67, -0.01]),
  headR: anchor('head', [-0.085, 1.67, -0.01]),
  throat: anchor('neck', [0, 1.52, 0.06]),
  chestMid: anchor('spine3', [0, 1.32, 0.135]),
  backMid: anchor('spine3', [0, 1.3, -0.145]),
  armpitL: anchor('spine3', [0.17, 1.31, 0]),
  armpitR: anchor('spine3', [-0.17, 1.31, 0]),
  ribL: anchor('spine2', [0.165, 1.17, 0]),
  ribR: anchor('spine2', [-0.165, 1.17, 0]),
  elbowL: onArm('foreL', 0, 0.03, 0.03),
  elbowR: onArm('foreR', 0, 0.03, 0.03),
  handL: onArm('handL', 0.5, 0.01, 0),
  handR: onArm('handR', 0.5, 0.01, 0),
  hipL: anchor('pelvis', [0.14, 0.98, 0.09]),
  hipR: anchor('pelvis', [-0.14, 0.98, 0.09]),
  thighL: anchor('thighL', [0.2, 0.7, 0.01]),
  thighR: anchor('thighR', [-0.2, 0.7, 0.01]),
  thighInL: anchor('thighL', [0.04, 0.72, 0]),
  thighInR: anchor('thighR', [-0.04, 0.72, 0]),
  kneeL: anchor('shinL', [0.15, 0.49, 0.08]),
  kneeR: anchor('shinR', [-0.15, 0.49, 0.08]),
  hamL: anchor('shinL', [0.15, 0.47, -0.08]),
  hamR: anchor('shinR', [-0.15, 0.47, -0.08]),
  shinL: anchor('shinL', [0.17, 0.32, 0.05]),
  shinR: anchor('shinR', [-0.17, 0.32, 0.05]),
  ankleL: anchor('shinL', [0.2, 0.15, -0.04]),
  ankleR: anchor('shinR', [-0.2, 0.15, -0.04]),
  footL: anchor('footL', [0.2, 0.03, 0.06]),
  footR: anchor('footR', [-0.2, 0.03, 0.06]),
}
/** Griffpunkte an den Beinen stehen erst fest, wenn die Beine gelöst sind */
export const onLeg = (id: AnchorId): boolean => /^(thigh|knee|ham|shin|ankle|foot)/.test(id)
