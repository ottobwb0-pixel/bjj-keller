import { Color, type BufferGeometry } from 'three'
import type { GiMode } from '../data/types.ts'
import { B, bones, FOOT_X } from './skeleton.ts'
import { cone, ellipsoid, loft, meshParts, smin, surfaceZ, union, type P3, type PartSpec, type Profile, type Sdf } from './sdf.ts'

export interface Look {
  skin: string
  hair: string
  /** Hauptfarbe des Gi bzw. des Rashguards */
  cloth: string
  /** Revers, Nähte, Ärmelstreifen */
  trim: string
  shorts: string
}

export interface BodyGeometry {
  head: BufferGeometry
  skin: BufferGeometry
  cloth: BufferGeometry
  belt: BufferGeometry
}

const torso: Profile = [
  [0.84, 0.15, 0.1, -0.012],
  [0.93, 0.163, 0.114, -0.016],
  [1.04, 0.144, 0.1, -0.004],
  [1.14, 0.142, 0.099, 0],
  [1.24, 0.16, 0.108, 0],
  [1.33, 0.176, 0.117, -0.002],
  [1.41, 0.165, 0.102, -0.01],
  [1.47, 0.1, 0.07, -0.02],
]
const jacket: Profile = [
  [0.75, 0.196, 0.152, -0.008],
  [0.86, 0.184, 0.142, -0.012],
  [0.975, 0.163, 0.122, -0.008],
  [1.06, 0.17, 0.126, 0],
  [1.2, 0.18, 0.13, 0],
  [1.33, 0.196, 0.137, -0.002],
  [1.41, 0.18, 0.12, -0.01],
  [1.478, 0.1, 0.084, -0.02],
]

const P = (bone: string): P3 => bones[B[bone]].pos.toArray() as P3
const lerp3 = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const names = (...n: string[]): number[] => n.map((x) => B[x])
const sides = [['L', 1], ['R', -1]] as const

/** Schneidet eine Form quer zur Achse a->b bei b gerade ab */
const cutEnd = (f: Sdf, a: P3, b: P3): Sdf => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]
  return (x, y, z) => Math.max(f(x, y, z), (x - b[0]) * n[0] + (y - b[1]) * n[1] + (z - b[2]) * n[2])
}

/** Leichte Stofffalten, stärker an Ellbogen, Taille und Knien */
const folds = (f: Sdf, amount: number): Sdf => (x, y, z) =>
  f(x, y, z) + amount * Math.sin(y * 62 + x * 21 + Math.sin(z * 30 + x * 14) * 1.6) * Math.sin(x * 34 - z * 27 + y * 9)

const TORSO_BONES = names('pelvis', 'spine1', 'spine2', 'spine3', 'neck', 'clavL', 'clavR', 'upperL', 'upperR', 'thighL', 'thighR')

function headParts(look: Look): PartSpec[] {
  const face = union(0.04,
    ellipsoid([0, 1.69, -0.008], [0.075, 0.09, 0.094]),
    ellipsoid([0, 1.645, 0.028], [0.057, 0.078, 0.064]),
    cone([0, 1.594, 0.046], [0, 1.6, 0.058], 0.027, 0.024),
    cone([0, 1.55, -0.01], [0, 1.62, -0.005], 0.053, 0.055),
  )
  const nose = cone([0, 1.676, 0.083], [0, 1.645, 0.095], 0.008, 0.012)
  const ears = union(0.004, ellipsoid([0.077, 1.656, -0.008], [0.011, 0.028, 0.018]), ellipsoid([-0.077, 1.656, -0.008], [0.011, 0.028, 0.018]))
  const skin = new Color(look.skin), hair = new Color(look.hair)
  const box = { min: [-0.1, 1.53, -0.13] as P3, max: [0.1, 1.8, 0.13] as P3, bones: names('head', 'neck') }
  // Haaransatz: Stirn hoch, hinter dem Ohr tief
  const line = (x: number, z: number): number => 1.632 + 0.108 * (1 / (1 + Math.exp(-(z - 0.018) * 46))) + x * x * 1.2
  return [
    {
      ...box, cell: 0.0074,
      sdf: (x, y, z) => smin(smin(face(x, y, z), nose(x, y, z), 0.026), ears(x, y, z), 0.01),
      color: (_x, _y, _z, c) => c.copy(skin),
    },
    {
      ...box, cell: 0.0066,
      sdf: (x, y, z) => -smin(-(face(x, y, z) - 0.0078), (y - line(x, z)) * 0.8, 0.012),
      color: (_x, _y, _z, c) => c.copy(hair),
    },
  ]
}
function handParts(look: Look): PartSpec[] {
  const skin = new Color(look.skin)
  return sides.map(([side, s]) => {
    const w = P(`hand${side}`), k = P(`fing${side}`)
    const l = Math.hypot(k[0] - w[0], k[1] - w[1])
    const d = [(k[0] - w[0]) / l, (k[1] - w[1]) / l]
    // Handsystem: a entlang der Finger, n Richtung Handfläche, t Richtung Daumen (+z)
    const pt = (a: number, n: number, t: number): P3 => [w[0] + d[0] * a + d[1] * s * n, w[1] + d[1] * a - d[0] * s * n, w[2] + t]
    const shapes: Sdf[] = [
      cone(pt(0.012, 0, 0.012), pt(0.08, 0, 0.024), 0.019, 0.016),
      cone(pt(0.012, 0, -0.006), pt(0.084, 0, 0.004), 0.019, 0.0155),
      cone(pt(0.012, 0, -0.014), pt(0.076, 0, -0.02), 0.018, 0.0145),
      cone(pt(-0.05, 0, 0), pt(0.015, 0, 0), 0.029, 0.024),
    ]
    const palm = union(0.014, ...shapes)
    const fingers = ([[0.027, 0.072], [0.009, 0.082], [-0.0095, 0.076], [-0.027, 0.06]] as const).map(([t, len]) =>
      cone(pt(0.08, 0, t * 0.95), pt(0.08 + len, 0.004, t * 1.12), 0.0098, 0.0076))
    const thumb = union(0.008, cone(pt(0.022, 0.006, 0.026), pt(0.054, 0.012, 0.05), 0.014, 0.0115), cone(pt(0.054, 0.012, 0.05), pt(0.088, 0.016, 0.056), 0.011, 0.0088))
    const e = pt(0.18, 0, 0), st = pt(-0.06, 0, 0)
    return {
      sdf: (x, y, z) => {
        let f = palm(x, y, z)
        for (const g of fingers) f = smin(f, g(x, y, z), 0.005)
        return smin(f, thumb(x, y, z), 0.012)
      },
      min: [Math.min(e[0], st[0]) - 0.04, Math.min(e[1], st[1]) - 0.04, -0.07],
      max: [Math.max(e[0], st[0]) + 0.04, Math.max(e[1], st[1]) + 0.04, 0.07],
      cell: 0.006,
      bones: names(`fore${side}`, `hand${side}`, `fing${side}`, `tip${side}`),
      color: (_x, _y, _z, c) => c.copy(skin),
    } satisfies PartSpec
  })
}

function footParts(look: Look): PartSpec[] {
  const skin = new Color(look.skin)
  return sides.map(([side, s]) => {
    const x0 = FOOT_X * s
    const f = union(0.025,
      cone([x0, 0.036, -0.045], [x0 + 0.006 * s, 0.03, 0.1], 0.035, 0.03),
      cone([x0 - 0.014 * s, 0.03, 0.02], [x0 - 0.014 * s, 0.026, 0.11], 0.028, 0.026),
      cone([x0, 0.1, -0.016], [x0 - 0.004 * s, 0.04, 0.07], 0.036, 0.026),
      cone([x0, 0.2, -0.012], [x0, 0.08, -0.014], 0.031, 0.036),
    )
    const toes = [[-0.026, 0.168, 0.0155], [-0.004, 0.172, 0.0115], [0.013, 0.164, 0.011], [0.027, 0.152, 0.0105], [0.039, 0.138, 0.01]]
      .map(([dx, z, r]) => cone([x0 + dx * s * 0.9, 0.024, 0.1], [x0 + dx * s, r + 0.001, z], r * 1.15, r))
    return {
      sdf: (x, y, z) => {
        let d = f(x, y, z)
        for (const t of toes) d = smin(d, t(x, y, z), 0.008)
        return Math.max(d, 0.001 - y)
      },
      min: [x0 - 0.075, -0.015, -0.1], max: [x0 + 0.075, 0.25, 0.2], cell: 0.0078,
      bones: names(`shin${side}`, `foot${side}`, `toe${side}`),
      color: (_x, _y, _z, c) => c.copy(skin),
    } satisfies PartSpec
  })
}

function neckPart(look: Look): PartSpec {
  const skin = new Color(look.skin)
  return {
    sdf: union(0.04, cone([0, 1.44, -0.022], [0, 1.585, -0.006], 0.064, 0.053), cone([-0.07, 1.42, -0.02], [0.07, 1.42, -0.02], 0.045, 0.045)),
    min: [-0.13, 1.36, -0.11], max: [0.13, 1.65, 0.1], cell: 0.011,
    bones: names('spine3', 'neck', 'head'),
    color: (_x, _y, _z, c) => c.copy(skin),
  }
}

/** Haut im Ausschnitt der Jacke */
function chestPart(look: Look): PartSpec {
  const skin = new Color(look.skin)
  const f = loft(torso, 0.008)
  return {
    sdf: (x, y, z) => Math.max(f(x, y, z), 1.14 - y, 0.01 - z, Math.abs(x) - 0.1),
    min: [-0.12, 1.12, -0.01], max: [0.12, 1.5, 0.15], cell: 0.012,
    bones: names('spine1', 'spine2', 'spine3', 'neck'),
    color: (_x, _y, _z, c) => c.copy(skin),
  }
}

function giCloth(look: Look): PartSpec[] {
  const main = new Color(look.cloth), trim = new Color(look.trim)
  const body = folds(loft(jacket), 0.0022)
  const trapez = union(0.05, cone([0.04, 1.43, -0.02], [0.17, 1.425, -0.012], 0.052, 0.068), cone([-0.04, 1.43, -0.02], [-0.17, 1.425, -0.012], 0.052, 0.068))

  const sleeve = sides.map(([side]) => {
    const a = P(`upper${side}`), e = P(`fore${side}`), w = P(`hand${side}`)
    const end = lerp3(e, w, 0.86)
    const f = union(0.04, cone(a, e, 0.078, 0.071), cone(e, lerp3(e, w, 1.1), 0.071, 0.061))
    return folds(cutEnd(f, e, end), 0.003)
  })

  // Revers: vom Nacken über die Brust gekreuzt in den Gürtel, links über rechts
  const lapel = (pts: [number, number][], lift: number): Sdf => {
    const nape: P3[] = [[0, 1.492, -0.092], [0.068 * Math.sign(pts[0][0]), 1.482, -0.035]]
    const front = pts.map(([x, y]) => [x, y, surfaceZ(jacket, x, y, lift, 1)] as P3)
    const path = [...nape, ...front]
    const segs = path.slice(1).map((p, i) => cone(path[i], p, 0.0175, 0.0175, 0.72))
    return (x, y, z) => { let d = 1; for (const s of segs) d = Math.min(d, s(x, y, z)); return d }
  }
  const left = lapel([[0.066, 1.43], [0.048, 1.34], [0.012, 1.21], [-0.035, 1.08], [-0.07, 0.97], [-0.095, 0.77]], 0.006)
  const right = lapel([[-0.066, 1.43], [-0.048, 1.34], [-0.016, 1.23], [0.01, 1.16]], 0.0)

  // Offener Ausschnitt, die Reversstreifen decken die Schnittkante ab
  const vee = (x: number, y: number, z: number): number => Math.min((y - 1.205) * 0.27 - Math.abs(x), z - 0.02)
  const top: PartSpec = {
    sdf: (x, y, z) => {
      let d = smin(body(x, y, z), trapez(x, y, z), 0.05)
      d = smin(d, (x > 0 ? sleeve[0] : sleeve[1])(x, y, z), 0.035)
      return Math.max(d, vee(x, y, z))
    },
    min: [-0.6, 0.73, -0.19], max: [0.6, 1.53, 0.19], cell: 0.0115,
    bones: [...TORSO_BONES, ...names('foreL', 'foreR')],
    color: (_x, _y, _z, c) => c.copy(main),
  }
  const collar: PartSpec = {
    sdf: (x, y, z) => Math.min(left(x, y, z), right(x, y, z)),
    min: [-0.14, 0.74, -0.14], max: [0.14, 1.53, 0.19], cell: 0.0078,
    bones: names('pelvis', 'spine1', 'spine2', 'spine3', 'neck', 'clavL', 'clavR', 'thighL', 'thighR'),
    color: (_x, _y, _z, c) => c.copy(trim),
  }
  const legs = sides.map(([side]) => {
    const h = P(`thigh${side}`), k = P(`shin${side}`), a = P(`foot${side}`)
    const end = lerp3(k, a, 0.86)
    const f = union(0.05, cone([h[0], h[1] - 0.02, -0.008], k, 0.104, 0.084), cone(k, [a[0], a[1], a[2]], 0.084, 0.074))
    return folds(cutEnd(f, k, end), 0.0034)
  })
  const hips = loft([[0.82, 0.158, 0.112, -0.014], [0.93, 0.17, 0.122, -0.016], [1.02, 0.15, 0.108, -0.006]])
  const pants: PartSpec = {
    sdf: (x, y, z) => {
      const l = Math.max(legs[0](x, y, z), 0.003 - x), r = Math.max(legs[1](x, y, z), 0.003 + x)
      return smin(Math.min(l, r), hips(x, y, z), 0.04)
    },
    min: [-0.31, 0.1, -0.17], max: [0.31, 1.05, 0.17], cell: 0.0122,
    bones: names('pelvis', 'spine1', 'thighL', 'thighR', 'shinL', 'shinR'),
    color: (_x, _y, _z, c) => c.copy(main),
  }
  return [top, collar, pants]
}

function beltPart(): PartSpec {
  const ring = loft(jacket, 0.011)
  const zf = surfaceZ(jacket, 0, 0.985, 0.014, 1)
  const tail = (s: number): Sdf => cone([0.012 * s, 0.975, zf + 0.006], [0.062 * s, 0.82, zf + 0.026], 0.019, 0.021, 0.36)
  const knot = ellipsoid([0, 0.985, zf + 0.006], [0.034, 0.024, 0.02])
  const t1 = tail(1), t2 = tail(-1)
  return {
    sdf: (x, y, z) => {
      const tilt = y - 0.985 - Math.abs(x) * 0.06
      const band = Math.max(ring(x, y, z), Math.abs(tilt) - 0.0215)
      return Math.min(band, knot(x, y, z), t1(x, y, z), t2(x, y, z))
    },
    min: [-0.22, 0.78, -0.18], max: [0.22, 1.04, 0.22], cell: 0.0088,
    bones: names('pelvis'),
    // Farbe kommt aus dem Material, damit die Stufe umschaltbar bleibt
    color: (_x, _y, _z, c) => c.set('#ffffff'),
  }
}

function noGiParts(look: Look): { skin: PartSpec[]; cloth: PartSpec[] } {
  const main = new Color(look.cloth), trim = new Color(look.trim), skin = new Color(look.skin), shorts = new Color(look.shorts)
  const body = loft(torso, 0.006)
  const shoulders = union(0.05, cone([0.04, 1.43, -0.02], [0.17, 1.425, -0.012], 0.046, 0.06), cone([-0.04, 1.43, -0.02], [-0.17, 1.425, -0.012], 0.046, 0.06))
  const pecs = union(0.04, ellipsoid([0.075, 1.335, 0.07], [0.085, 0.06, 0.05]), ellipsoid([-0.075, 1.335, 0.07], [0.085, 0.06, 0.05]))
  const arms = sides.map(([side]) => {
    const a = P(`upper${side}`), e = P(`fore${side}`), w = P(`hand${side}`)
    const f = union(0.03, cone(a, e, 0.058, 0.044), cone(e, w, 0.046, 0.032), cone(lerp3(a, e, 0.35), lerp3(a, e, 0.7), 0.054, 0.05), cone(lerp3(e, w, 0.12), lerp3(e, w, 0.45), 0.049, 0.042))
    return cutEnd(f, e, lerp3(e, w, 0.9))
  })
  const rash: PartSpec = {
    sdf: (x, y, z) => smin(smin(smin(body(x, y, z), shoulders(x, y, z), 0.05), pecs(x, y, z), 0.04), (x > 0 ? arms[0] : arms[1])(x, y, z), 0.035),
    min: [-0.6, 0.82, -0.17], max: [0.6, 1.53, 0.17], cell: 0.011,
    bones: [...TORSO_BONES, ...names('foreL', 'foreR')],
    color: (x, y, z, c) => {
      // Ärmel abgesetzt, mit weicher Naht rund um die Schulter
      const along = (Math.abs(x) - 0.18) * 0.643 - (y - 1.425) * 0.766
      const onArm = (x > 0 ? arms[0] : arms[1])(x, y, z) < 0.012
      const t = onArm ? Math.min(1, Math.max(0, (along - 0.04) / 0.014)) : 0
      c.copy(main).lerp(trim, t)
    },
  }
  const thighs = sides.map(([side]) => {
    const h = P(`thigh${side}`), k = P(`shin${side}`), a = P(`foot${side}`)
    const short = cutEnd(cone([h[0], h[1] - 0.02, -0.006], k, 0.098, 0.088), h, lerp3(h, k, 0.62))
    const leg = union(0.04,
      cone([h[0], h[1], -0.004], k, 0.084, 0.054),
      cone(lerp3(h, k, 0.2), lerp3(h, k, 0.65), 0.079, 0.064),
      cone(k, a, 0.052, 0.036),
      cone([k[0], k[1] - 0.08, k[2] - 0.016], [k[0], k[1] - 0.2, k[2] - 0.016], 0.052, 0.044))
    return { short, leg }
  })
  const hips = loft([[0.82, 0.154, 0.11, -0.014], [0.93, 0.18, 0.131, -0.016], [1.02, 0.168, 0.124, -0.006]])
  const shortsPart: PartSpec = {
    sdf: (x, y, z) => smin(Math.min(Math.max(thighs[0].short(x, y, z), 0.003 - x), Math.max(thighs[1].short(x, y, z), 0.003 + x)), hips(x, y, z), 0.04),
    min: [-0.28, 0.6, -0.16], max: [0.28, 1.05, 0.16], cell: 0.0105,
    bones: names('pelvis', 'spine1', 'thighL', 'thighR', 'shinL', 'shinR'),
    color: (_x, y, _z, c) => c.copy(y > 0.985 ? trim : shorts),
  }
  const legParts: PartSpec[] = sides.map(([side, s], i) => ({
    // Oben abgeschnitten, sonst schaut Haut durch die Shorts
    sdf: (x, y, z) => Math.max(thighs[i].leg(x, y, z), y - 0.71),
    min: [0.16 * s - 0.14, 0.05, -0.12], max: [0.16 * s + 0.14, 0.74, 0.12], cell: 0.011,
    bones: names('pelvis', `thigh${side}`, `shin${side}`, `foot${side}`),
    color: (_x, _y, _z, c) => c.copy(skin),
  }))
  return { skin: legParts, cloth: [rash, shortsPart] }
}

export function buildBody(look: Look, mode: GiMode): BodyGeometry {
  const extra = mode === 'nogi' ? noGiParts(look) : null
  return {
    head: meshParts(headParts(look)),
    skin: meshParts([neckPart(look), ...(extra ? [] : [chestPart(look)]), ...handParts(look), ...footParts(look), ...(extra?.skin ?? [])]),
    cloth: meshParts(extra ? extra.cloth : giCloth(look)),
    belt: meshParts([beltPart()]),
  }
}
