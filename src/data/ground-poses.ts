import { foot, hand, kneel, leg, mirror, mod, pair, post, prone, seated, supine, swap, turtle, tweak } from './pose-kit.ts'
import type { FighterPose, PairPose } from './types.ts'

/*
 * Jede Paar-Pose steht einmal hier: aus Sicht des Unteren (Guard, Half, Side, Mount)
 * oder des Angreifers (Rücken, Turtle, Front Headlock). "name" = Spieler hat diese Rolle,
 * "name~" = Rollen getauscht.
 * Seiten: Der Obere sitzt in Side Control auf der linken Seite des Unteren (+x).
 */

const E: [number, number, number] = [0, 0, 0]

// ---------------------------------------------------------------- Closed Guard
const cgTop = mod(kneel, {
  fL: leg([0.17, 0.06, -0.18], [0.33, 0.07, 0.2], 55), fR: leg([-0.17, 0.06, -0.18], [-0.33, 0.07, 0.2], 55),
})
const cgBottom = mod(supine, {
  pelvis: [0, 0.14, 0], pelvisRot: [-92, 0, 0], spine: [12, 0, 0], neck: [20, 0, 0],
  fL: leg([0.05, 0.05, -0.06], [0.38, 0.42, 0.3], 35, 'lowBack'), fR: leg([-0.05, 0.02, -0.11], [-0.38, 0.42, 0.3], 35, 'lowBack'),
})
const CG: [number, number, number] = [0, 0.37, 180]
const upright = pair(cgBottom, mod(cgTop, {
  pelvisRot: [0, 0, 0], spine: [4, 0, 0], neck: [4, 0, 0],
  L: hand('hipR', [0, 0.1, 0.03], [0.6, -0.6, -0.6], 0.3, [0, 0, -1]), R: hand('hipL', [0, 0.1, 0.03], [-0.6, -0.6, -0.6], 0.3, [0, 0, -1]),
}), CG)
const cgLean = mod(cgTop, {
  pelvisRot: [22, 0, 0], spine: [24, 0, 0], neck: [-24, 0, 0],
  L: hand('bellyR', [-0.02, 0.08, 0.02], [1, -0.6, 0], 0.5, [0, 0, -1]), R: hand('bellyL', [0.02, 0.08, 0.02], [-1, -0.6, 0], 0.5, [0, 0, -1]),
})
const cgGrips = pair(mod(cgBottom, {
  spine: [26, 0, 0], neck: [26, 0, 0],
  R: hand('collarL', E, [-0.8, -1, 0], 0.95, [0.2, 0, -1]), L: hand('sleeveR', E, [0.8, -1, 0], 0.95, [0, 0.2, -1]),
}), cgLean, CG)
const cgGripsNogi = tweak(cgGrips, { R: hand('nape', E, [-0.8, -1, 0.1], 0.55, [0, -0.2, 1]), L: hand('wristR', E, [0.8, -1, 0], 0.9) })
const cgDown = mod(cgTop, {
  pelvis: [0, 0.37, 0], pelvisRot: [58, 0, 0], spine: [36, 0, 0], neck: [-6, 34, 0],
  L: post(0.34, 0.5), R: post(-0.34, 0.5),
})
const cgHigh = { fL: leg([0.05, 0.16, -0.06], [0.36, 0.5, 0.2], 35, 'lowBack'), fR: leg([-0.05, 0.13, -0.11], [-0.36, 0.5, 0.2], 35, 'lowBack') }
const broken = pair(mod(cgBottom, {
  ...cgHigh, spine: [22, 0, 0], neck: [22, -12, 0],
  R: hand('nape', [0.02, 0, 0], [-1, -0.3, 0], 0.5, [0, 0, 1]), L: hand('tricepR', E, [1, -0.6, 0], 0.7, [0, 0, 1]),
}), cgDown, CG)
const headControl = tweak(broken, { R: hand('headL', [-0.03, 0, -0.07], [-1, -0.3, 0], 0.35, [-1, 0, 0.4]), L: hand('nape', [-0.03, 0, 0], [1, -0.4, 0], 0.5, [0, 0, 1]) }, { neck: [14, 20, 0] })
const posted = pair(mod(cgBottom, {
  pelvisRot: [-84, -12, 0], spine: [34, -10, 0],
  R: hand('shoulderL', E, [-0.8, -1, 0], 0.5, [0, 0, -1]), L: hand('wristR', E, [0.8, -1, 0], 0.9),
}), mod(cgDown, { pelvisRot: [30, 0, 0], spine: [26, 8, -6], neck: [-20, 0, 0], R: post(-0.46, 0.34), L: hand('bellyR', [-0.02, 0.08, 0.02], [1, -0.6, 0], 0.5, [0, 0, -1]) }), CG)
const overhook = tweak(broken, {
  L: hand('armpitR', [0.07, -0.06, 0.09], [1, 0.2, -0.2], 0.8, [0.4, 0, -1]), R: hand('nape', [0.02, 0, 0], [-1, -0.3, 0], 0.5, [0, 0, 1]),
  fL: leg([0.02, 0.22, -0.08], [0.36, 0.55, 0.12], 35, 'lowBack'),
}, { R: post(-0.4, 0.42) })
const collarDeep = tweak(broken, {
  R: hand('collarR', [0.01, 0.09, -0.03], [-1, -0.5, 0], 0.95, [0, 0, 1]), L: hand('collarL', [0, 0.02, 0], [1, -0.6, 0], 0.95, [0, 0, -1]),
}, { pelvisRot: [42, 0, 0], neck: [-14, 0, 0] })
const crossChoke = tweak(collarDeep, {
  spine: [30, 0, 0], R: hand('collarR', [0.0, 0.13, -0.06], [-1, -0.1, -0.5], 1, [0, 0, 1]), L: hand('collarL', [0, 0.12, -0.05], [1, -0.1, -0.5], 1, [0, 0, 1]),
}, { pelvisRot: [54, 0, 0], spine: [38, 0, 0], neck: [18, 0, 0], L: hand('tricepR', E, [0.8, -1, 0], 0.5), R: hand('tricepL', E, [-0.8, -1, 0], 0.5) })

/** Hüfte gedreht, sein rechter Arm isoliert, Beine hoch am Rücken */
const angle = pair(mod(cgBottom, {
  pelvis: [0.06, 0.18, 0], pelvisRot: [-100, -38, 0], spine: [26, 6, 0], neck: [20, 10, 0],
  L: hand('tricepR', E, [0.8, -1, 0], 0.7, [0, 0, 1]), R: hand('wristR', E, [-0.8, -1, 0], 0.9),
  fR: leg([0.0, -0.02, -0.08], [-0.34, 0.62, 0.02], 35, 'backMid'), fL: leg([-0.04, -0.1, -0.1], [0.4, 0.5, 0.2], 35, 'backMid'),
}), mod(cgDown, { pelvisRot: [42, 0, 0], spine: [30, 0, 0], neck: [-10, 0, 0], R: hand('chestMid', [0.02, -0.05, 0.05], [-1, -0.4, 0], 0.5), L: post(0.36, 0.44) }), CG)

const triEntry = pair(mod(cgBottom, {
  pelvis: [0.03, 0.2, 0.06], pelvisRot: [-106, -14, 0], spine: [30, 0, 0], neck: [26, 0, 0],
  L: hand('wristR', E, [0.8, -1, 0], 0.9), R: hand('nape', [0.02, 0.06, 0], [-0.6, -1, 0], 0.5, [0, 0, 1]),
  fR: leg([-0.16, -0.02, -0.06], [-0.3, 0.75, 0.0], 20, 'nape'), fL: leg([-0.02, -0.06, -0.09], [0.42, 0.5, 0.2], 35, 'backMid'),
}), mod(cgDown, {
  pelvisRot: [36, 0, 0], spine: [34, 0, 0], neck: [6, 0, 0],
  R: hand('chestMid', [0.0, -0.02, 0.06], [-0.6, -1, 0], 0.5), L: hand('hipR', [-0.04, 0.02, 0.02], [1, -0.4, 0], 0.5),
}), CG)
const triLocked = tweak(triEntry, {
  L: hand('nape', [-0.03, 0.06, 0], [0.6, -1, 0], 0.5, [0, 0, 1]),
  fR: leg([-0.19, -0.05, -0.07], [-0.3, 0.75, -0.02], 20, 'nape'), fL: leg([0.1, -0.16, -0.12], [0.26, 0.72, 0.16], 40, 'backMid'),
}, { pelvisRot: [42, 0, 0], neck: [16, 0, 0], R: hand('chestMid', [-0.1, 0, 0.05], [-0.6, -1, 0], 0.5) })
const triAngle = tweak(triLocked, { pelvisRot: [-106, -34, 0], pelvis: [0.08, 0.2, 0.06], R: hand('own.shinR', [0, 0, 0], [-1, -0.4, 0], 0.8) }, { pelvisRot: [46, 0, 6] })
const triTap = tweak(triAngle, { spine: [44, 0, 0], neck: [32, 0, 0], R: hand('nape', [0.03, 0.07, 0], [-0.6, -1, 0], 0.6, [0, 0, 1]), L: hand('nape', [-0.03, 0.07, 0], [0.6, -1, 0], 0.6, [0, 0, 1]) }, { spine: [42, 0, 4], neck: [30, 0, 0] })

const armbarGuard = pair(mod(supine, {
  pelvis: [0.14, 0.22, 0.02], pelvisRot: [-104, -78, 0], spine: [4, 0, 0], neck: [14, 0, 0],
  L: hand('wristR', [0, 0, 0], [0.8, -1, 0], 0.9), R: hand('wristR', [0, -0.05, 0.02], [-0.8, -1, 0], 0.9),
  fR: leg([0.12, 0.0, -0.09], [-0.2, 0.62, 0.26], 30, 'backMid'), fL: leg([0.16, 0.02, -0.02], [-0.06, 0.8, -0.08], 25, 'nape'),
}), mod(cgDown, {
  pelvisRot: [30, 0, 0], spine: [26, 0, 0], neck: [10, 24, 0],
  R: hand('chestMid', [0, 0.1, 0.08], [-0.4, -1, 0], 0.4), L: post(0.34, 0.36),
}), [0, 0.4, 180])

/** Beide schauen in dieselbe Richtung, Spieler sitzt rechts neben ihm, linkes Bein über seiner Schulter */
const omoplata = pair(mod(seated, {
  pelvis: [0, 0.13, 0], pelvisRot: [-12, 12, 0], spine: [34, 10, 0],
  L: hand('lowBack', [0, 0.04, -0.02], [0.8, -0.3, 0], 0.5, [0, 0, 1]), R: hand('wristR', E, [-0.6, -1, 0], 0.8),
  fL: leg([0.5, 0.1, 0.52], [0.22, 0.42, 0.34], 25), fR: leg([0.16, 0.1, 0.5], [-0.2, 0.3, 0.35], 25),
}), mod(turtle, {
  pelvis: [0, 0.34, -0.2], pelvisRot: [96, -8, 0], spine: [8, 0, 0], neck: [-6, -50, 0],
  R: hand('own.lowBack', [-0.05, 0.06, -0.06], [-1, 0.4, -0.5], 0.5), L: hand('root', [0.34, 0.04, 0.46], [1, 0, -0.4], 0.2, [0, -1, 0]),
}), [0.44, 0.1, 0])
const omoplataTap = tweak(omoplata, { pelvisRot: [8, 12, 0], spine: [46, 10, 0], pelvis: [0.02, 0.14, 0.06] }, { pelvis: [0, 0.24, -0.24], R: hand('own.backMid', [-0.04, 0, -0.1], [-1, 0.6, -0.5], 0.5) })

const kimuraGrip = pair(mod(cgBottom, {
  pelvisRot: [-80, -18, 0], spine: [32, -8, 0], neck: [14, 0, 0],
  L: hand('wristR', E, [0.8, -1, 0], 0.9), R: hand('own.wristL', [0, 0, 0], [-0.6, 0.6, 0.6], 0.9),
}), mod(cgDown, { pelvisRot: [36, 0, 0], spine: [28, 6, -8], neck: [-12, 20, 0], R: hand('root', [-0.42, 0.14, 0.3], [-1, 0.2, -0.6], 0.5), L: post(0.34, 0.4) }), CG)
const kimuraTap = tweak(kimuraGrip, { pelvisRot: [-96, -48, 0], pelvis: [0.08, 0.16, 0], spine: [22, -6, 0] },
  { pelvisRot: [48, 0, -10], spine: [26, 8, -12], R: hand('own.lowBackR', [-0.16, 0.16, -0.1], [-1, 0.5, -0.3], 0.5) })
const guillotine = pair(mod(cgBottom, {
  pelvisRot: [-84, 10, 0], spine: [30, -6, 0], neck: [10, -10, 0],
  R: hand('throat', [0.0, -0.02, 0.0], [-1, -0.2, 0.1], 0.9, [0, 1, -0.2]), L: hand('own.wristR', E, [0.8, -0.8, 0], 0.9),
}), mod(cgDown, { pelvisRot: [46, 0, 0], spine: [38, 0, 6], neck: [34, 0, 0], L: hand('tricepR', E, [0.8, -1, 0], 0.5), R: post(-0.34, 0.4) }), [-0.1, 0.37, 180])
const guillotineTap = tweak(guillotine, { pelvisRot: [-94, 12, 0], pelvis: [0, 0.2, 0], ...cgHigh, spine: [36, -8, 0] }, { neck: [46, 0, 0] })

/** Der Obere stellt ein Knie in die Mitte und drückt die Beine auf */
const kneeMiddle = pair(mod(cgBottom, {
  fL: leg([0.02, -0.04, -0.04], [0.46, 0.4, 0.25], 35, 'lowBack'), fR: leg([-0.06, -0.08, -0.06], [-0.46, 0.4, 0.25], 35, 'lowBack'),
}), mod(kneel, {
  pelvis: [0, 0.46, 0], pelvisRot: [4, 0, 0], spine: [8, 0, 0],
  fL: leg([0.04, 0.06, -0.2], [0.04, 0.1, 0.26], 55), fR: foot(-0.42, 0.06, 35),
  L: hand('thighR', [0, 0.1, 0.04], [0.8, -0.6, 0], 0.3), R: hand('thighL', [0, 0.1, 0.04], [-0.8, -0.6, 0], 0.3),
}), [0, 0.42, 180])
const standInGuard = pair(mod(cgBottom, {
  pelvis: [0, 0.2, 0.05], pelvisRot: [-108, 0, 0], spine: [30, 0, 0],
  fL: leg([0.0, -0.02, 0.05], [0.34, 0.6, 0.2], -10, 'hipR'), fR: leg([0.0, -0.02, 0.05], [-0.34, 0.6, 0.2], -10, 'hipL'),
  L: hand('sleeveR', E, [0.8, -1, 0], 0.9), R: hand('sleeveL', E, [-0.8, -1, 0], 0.9),
}), mod(kneel, {
  pelvis: [0, 0.78, -0.1], pelvisRot: [26, 0, 0], spine: [20, 0, 0], neck: [-20, 0, 0],
  fL: foot(0.24, 0.12, 16), fR: foot(-0.24, -0.12, 26),
  L: hand('kneeR', E, [0.7, -1, 0], 0.5, [0, 0, -1]), R: hand('kneeL', E, [-0.7, -1, 0], 0.5, [0, 0, -1]),
}), [0, 0.62, 180])

// ---------------------------------------------------------------- Open Guard, Passing
const openBottom = mod(supine, {
  pelvis: [0, 0.15, 0], pelvisRot: [-104, 0, 0], spine: [42, 0, 0], neck: [26, 0, 0],
  fL: leg([0.2, 0.52, 0.42], [0.3, 0.56, 0.12], 0), fR: leg([-0.2, 0.46, 0.46], [-0.3, 0.52, 0.14], 0),
})
const standTop: FighterPose = mod(kneel, {
  pelvis: [0, 0.8, -0.08], pelvisRot: [24, 0, 0], spine: [20, 0, 0], neck: [-22, 0, 0],
  fL: foot(0.2, 0.18, 10), fR: foot(-0.2, -0.18, 30, 0, 8),
  L: hand('root', [0.2, 0.86, 0.46], [0.6, -1, -0.2], 0.2, [0, -0.6, 0.6]), R: hand('root', [-0.2, 0.84, 0.42], [-0.6, -1, -0.2], 0.2, [0, -0.6, 0.6]),
})
const ogLegs = pair(openBottom, standTop, [0, 1.02, 180])
const ogControl = pair(openBottom, mod(standTop, {
  pelvis: [0, 0.74, -0.06], pelvisRot: [34, 0, 0], spine: [24, 0, 0],
  L: hand('shinR', E, [0.7, -0.8, 0], 0.9, [0, 0, -1]), R: hand('shinL', E, [-0.7, -0.8, 0], 0.9, [0, 0, -1]),
}), [0, 0.98, 180])
const torreandoMid = pair(mod(openBottom, {
  pelvisRot: [-96, 0, 0, -30], fL: leg([-0.2, 0.4, 0.5], [0.1, 0.5, 0.25], 0), fR: leg([-0.42, 0.32, 0.44], [-0.34, 0.4, 0.2], 0),
}), mod(standTop, {
  pelvis: [0, 0.7, -0.04], pelvisRot: [36, 0, 0], spine: [22, 0, 0],
  L: hand('shinR', E, [0.7, -0.8, 0], 0.9, [0, 0, -1]), R: hand('shinL', E, [-0.7, -0.8, 0], 0.9, [0, 0, -1]),
}), [0.5, 0.62, -140])
const kneeCut = pair(mod(supine, {
  pelvisRot: [-90, 0, 0, 24], spine: [20, 0, 0], neck: [20, 8, 0],
  fL: leg([0.2, 0.12, 0.62], [0.2, 0.2, 0.36], 20), fR: leg([-0.26, 0.34, 0.5], [-0.36, 0.5, 0.2], 10),
  L: hand('shoulderR', E, [0.8, -1, 0], 0.3, [0, 0, -1]), R: hand('bicepL', E, [-0.8, -1, 0], 0.4),
}), mod(kneel, {
  pelvis: [0, 0.42, 0], pelvisRot: [40, 14, 0], spine: [18, 0, 0], neck: [-20, 0, 0],
  fL: leg([0.16, 0.12, -0.02], [-0.12, 0.2, 0.34], 45), fR: foot(-0.38, -0.2, 40, 0, 20),
  L: hand('collarR', [0, 0.02, 0], [0.8, -0.6, 0], 0.8, [0, 0, -1]), R: hand('sleeveL', E, [-0.8, -0.6, 0], 0.8),
}), [0.1, 0.36, 180])
const kneeCutLocked = tweak(kneeCut, {
  pelvisRot: [-90, 0, 0, 8], neck: [6, -30, 0], L: hand('bicepR', E, [0.8, -1, 0], 0.4), R: hand('backMid', [0.06, -0.05, 0], [-1, 0, 0], 0.3, [0, 0, 1]),
}, {
  root: [0.14, 0.2, 180], pelvis: [0, 0.34, 0], pelvisRot: [62, 10, 0], spine: [8, 0, 0], neck: [-16, 20, 0],
  L: hand('scapR', [0, 0.02, 0], [1, 0.1, -0.2], 0.3, [0, 0, 1]), R: hand('shoulderR', [0.06, 0.02, -0.09], [-1, 0.1, 0], 0.5, [0, 0, 1]),
})
const legDrag = pair(mod(supine, {
  pelvisRot: [-90, 0, 0, -46], spine: [14, 24, 0], neck: [18, 10, 0],
  fL: leg([-0.5, 0.2, 0.34], [-0.16, 0.32, 0.36], 15), fR: leg([-0.46, 0.08, 0.16], [-0.3, 0.1, 0.42], 20),
  L: hand('shoulderR', E, [0.8, -1, 0], 0.3, [0, 0, -1]), R: hand('root', [-0.4, 0.04, -0.4], [-1, 0, 0], 0.2),
}), mod(kneel, {
  pelvis: [0, 0.4, 0], pelvisRot: [42, 6, 0], spine: [16, 0, 0], neck: [-20, 0, 0],
  L: hand('kneeL', [-0.02, 0.02, 0], [0.9, -0.6, 0], 0.7), R: hand('collarL', E, [-0.8, -0.8, 0], 0.8, [0, 0, -1]),
  fL: leg([0.24, 0.06, -0.14], [0.2, 0.08, 0.24], 50), fR: foot(-0.34, -0.1, 34, 0, 16),
}), [0.2, 0.36, 190])
const overUnder = pair(mod(supine, {
  pelvis: [0, 0.22, 0], pelvisRot: [-116, 0, 0], spine: [34, 0, 0], neck: [24, 0, 0],
  fL: leg([0.02, 0.0, -0.1], [0.28, 0.66, 0.1], 10, 'scapR'), fR: leg([-0.3, 0.12, 0.6], [-0.4, 0.3, 0.3], 10),
  L: hand('head', [0, 0, 0.02], [0.8, -1, 0], 0.3), R: hand('shoulderL', E, [-0.8, -1, 0], 0.3),
}), mod(prone, {
  pelvis: [0, 0.48, 0], pelvisRot: [66, 0, 0], spine: [14, 0, 0], neck: [-4, 30, 0],
  R: hand('hipL', [0.06, 0, -0.1], [-1, -0.2, 0], 0.8), L: hand('thighR', [0, 0.06, 0.02], [1, -0.3, 0], 0.7),
  fL: foot(0.24, -0.42, 20, 0, 40), fR: foot(-0.24, -0.5, 20, 0, 40),
}), [0.04, 0.7, 180])

// ---------------------------------------------------------------- Offene Guards unten
const butterflyTop = mod(kneel, {
  pelvis: [0, 0.42, 0], pelvisRot: [20, 0, 0], spine: [22, 0, 0], neck: [-22, 0, 0],
  fL: leg([0.2, 0.06, -0.24], [0.34, 0.07, 0.16], 55), fR: leg([-0.2, 0.06, -0.24], [-0.34, 0.07, 0.16], 55),
  L: hand('shoulderR', E, [0.8, -1, 0], 0.4, [0, 0, -1]), R: hand('bicepL', E, [-0.8, -1, 0], 0.4),
})
const butterfly = pair(mod(seated, {
  fL: leg([0.13, 0.12, 0.42], [0.42, 0.3, 0.22], 10), fR: leg([-0.13, 0.12, 0.42], [-0.42, 0.3, 0.22], 10),
  R: hand('collarL', E, [-0.8, -1, 0], 0.9, [0.2, 0, -1]), L: hand('sleeveR', E, [0.8, -1, 0], 0.9),
}), butterflyTop, [0, 0.66, 180])
const butterflyNogi = tweak(butterfly, { R: hand('nape', E, [-0.6, -1, 0], 0.5, [0, 0, 1]), L: hand('wristR', E, [0.8, -1, 0], 0.9) })
const butterflyUnder = pair(mod(seated, {
  pelvis: [0, 0.13, 0.04], pelvisRot: [-6, 0, 0], spine: [36, 8, 6], neck: [-6, 0, 16],
  fL: leg([0.13, 0.12, 0.4], [0.42, 0.3, 0.22], 10), fR: leg([-0.13, 0.12, 0.4], [-0.42, 0.3, 0.22], 10),
  L: hand('scapR', [0.03, -0.04, 0], [1, -0.4, 0.2], 0.4, [0, 0, 1]), R: hand('bicepL', E, [-0.8, -1, 0], 0.5),
}), mod(butterflyTop, {
  R: hand('scapL', [0, 0, 0], [-1, 0, 0], 0.4, [0, 0, 1]), L: hand('shoulderR', E, [0.8, -1, 0], 0.4, [0, 0, -1]), neck: [-12, 0, 14],
}), [0.04, 0.56, 180])
const butterflyReady = tweak(butterflyUnder, {
  R: hand('sleeveL', E, [-0.8, -1, 0], 0.95), spine: [32, 8, 14], pelvisRot: [-14, 0, 8],
}, { pelvisRot: [28, 0, -6], L: hand('root', [0.3, 0.5, 0.34], [0.8, -1, 0], 0.5) })
const sweepMid = pair(mod(seated, {
  pelvis: [0, 0.16, 0], pelvisRot: [-60, 0, 0, -50], spine: [24, 0, 0],
  L: hand('scapR', [0.03, -0.04, 0], [1, -0.4, 0.2], 0.4), R: hand('sleeveL', E, [-0.8, -1, 0], 0.9),
  fL: leg([0.16, 0.5, 0.4], [0.3, 0.5, 0.15], 0), fR: leg([-0.2, 0.1, 0.45], [-0.36, 0.25, 0.2], 10),
}), mod(kneel, {
  pelvis: [0.1, 0.56, 0], pelvisRot: [20, 0, 64], spine: [10, 0, 10], neck: [0, 0, 10],
  L: hand('root', [0.5, 0.3, 0.2], [1, 0, 0], 0.2), R: hand('shoulderR', [0, 0, 0], [-1, 0, 0], 0.4),
  fL: leg([0.1, 0.1, -0.2], [0.3, 0.2, 0.1], 40), fR: leg([-0.44, 0.8, 0.1], [-0.34, 0.75, 0.3], 30),
}), [-0.1, 0.42, 180])

const dlrTop = mod(standTop, { fL: foot(0.16, 0.34, 12), fR: foot(-0.24, -0.22, 34), pelvis: [0, 0.8, 0.02] })
const dlr = pair(mod(openBottom, {
  pelvis: [-0.02, 0.15, 0], pelvisRot: [-100, 8, 0], spine: [40, 0, 0],
  fR: leg([-0.04, 0.06, 0.06], [-0.42, 0.45, 0.2], 20, 'hamL'), fL: leg([0, -0.03, 0.06], [0.28, 0.6, 0.2], -15, 'hipR'),
  R: hand('ankleL', E, [-0.8, -0.8, 0], 0.9), L: hand('kneeR', E, [0.8, -1, 0], 0.8),
}), dlrTop, [0.04, 0.74, 180])
const dlrGrips = tweak(dlr, { L: hand('sleeveR', E, [0.8, -1, 0], 0.95) }, { pelvisRot: [30, 0, 0], R: hand('root', [-0.1, 0.72, 0.52], [-0.7, -1, 0], 0.4) })
const tripodMid = tweak(dlrGrips, {
  spine: [46, 0, 0], fL: leg([0, -0.02, 0.06], [0.2, 0.6, 0.3], -15, 'hipR'), fR: leg([0.04, -0.12, -0.02], [-0.3, 0.2, 0.3], 20, 'hamR'),
}, { pelvis: [0, 0.6, -0.3], pelvisRot: [-30, 0, 0], spine: [30, 0, 0], fL: leg([0.1, 0.3, 0.36], [0.14, 0.6, 0.2], 0), fR: leg([-0.2, 0.1, 0.05], [-0.24, 0.5, 0.1], 0), L: post(0.4, -0.5), R: hand('root', [-0.2, 0.7, 0.4], [-0.7, -1, 0], 0.4) })

const spider = pair(mod(openBottom, {
  pelvisRot: [-106, 0, 0], spine: [34, 0, 0],
  fL: leg([0, 0, 0.05], [0.36, 0.6, 0.15], -10, 'bicepR'), fR: leg([0, 0, 0.05], [-0.36, 0.6, 0.15], -10, 'bicepL'),
  L: hand('wristR', [0, 0.02, 0], [0.8, -1, 0], 0.95), R: hand('wristL', [0, 0.02, 0], [-0.8, -1, 0], 0.95),
}), mod(standTop, { L: hand('root', [0.34, 0.74, 0.5], [0.8, -0.6, 0], 0.5), R: hand('root', [-0.34, 0.74, 0.5], [-0.8, -0.6, 0], 0.5) }), [0, 0.88, 180])
const lasso = tweak(spider, {
  fL: leg([0.06, 0.02, -0.04], [0.48, 0.5, 0.2], 10, 'tricepR'), L: hand('wristR', [0, 0.02, 0], [0.8, -1, 0], 0.95),
}, { pelvisRot: [32, 0, 0], R: hand('root', [-0.3, 0.6, 0.6], [-1, -0.2, 0], 0.5) })

const slx = pair(mod(openBottom, {
  pelvis: [0.02, 0.2, 0], pelvisRot: [-100, 14, 0], spine: [26, 0, 0],
  fR: leg([0.02, -0.06, 0.05], [-0.34, 0.5, 0.15], -10, 'hipL'), fL: leg([-0.1, 0.04, 0.02], [0.2, 0.5, 0.28], 20, 'hamL'),
  R: hand('ankleL', [0.02, 0.02, 0], [-0.8, -0.6, 0], 0.9), L: hand('kneeR', E, [0.8, -1, 0], 0.6),
}), mod(standTop, { pelvis: [-0.04, 0.82, -0.02], fL: foot(0.2, 0.36, 8), fR: foot(-0.3, -0.16, 34) }), [0.06, 0.5, 180])
const ashiTop = mod(seated, {
  pelvis: [0, 0.13, 0], pelvisRot: [-30, 0, 0], spine: [42, 0, 0], neck: [-4, 0, 0],
  fL: leg([0.26, 0.28, 0.76], [0.2, 0.36, 0.42], 10), fR: leg([-0.34, 0.08, 0.36], [-0.38, 0.4, 0.2], 10),
  L: post(0.36, -0.28), R: hand('shinR', E, [-0.8, -0.6, 0], 0.5),
})
const ashi = pair(mod(seated, {
  pelvisRot: [-46, 0, 0, 0], spine: [34, 0, 0], neck: [4, 0, 0],
  fR: leg([0.02, -0.05, 0.05], [-0.4, 0.3, 0.3], -5, 'hipL'), fL: leg([-0.12, 0.02, 0.02], [0.22, 0.4, 0.34], 25, 'hamL'),
  R: hand('ankleL', [0.02, 0.03, 0.02], [-1, -0.4, -0.2], 0.8), L: hand('shinL', [0, 0.04, 0.02], [0.8, -0.6, 0], 0.6),
}), ashiTop, [0.06, 0.82, 180])
const ashiLocked = tweak(ashi, {
  pelvisRot: [-62, 0, 0], R: hand('ankleL', [-0.05, 0.0, -0.03], [-1, -0.2, -0.4], 0.8, [0, 1, 0]), L: hand('own.wristR', E, [0.8, -0.6, 0], 0.9),
}, { fL: leg([0.24, 0.32, 0.78], [0.2, 0.38, 0.42], 14) })
const ashiTap = tweak(ashiLocked, { pelvis: [0, 0.2, 0], pelvisRot: [-92, 0, 0, -24], spine: [-12, 0, 0], neck: [-6, 0, 0] }, {
  pelvisRot: [-44, 0, 0], fL: leg([0.24, 0.36, 0.8], [0.2, 0.38, 0.42], 46),
})
const ashiFree = tweak(ashi, { R: hand('kneeL', E, [-0.8, -0.6, 0], 0.5), pelvisRot: [-40, 0, 0] }, {
  pelvisRot: [-4, 0, 0], spine: [36, 0, 0], L: hand('wristR', E, [0.8, -0.8, 0], 0.8), R: hand('wristL', E, [-0.8, -0.8, 0], 0.8),
  fL: leg([0.24, 0.16, 0.62], [0.24, 0.4, 0.36], 5), fR: leg([0, 0, 0.06], [-0.3, 0.4, 0.3], -10, 'hipL'),
})

// ---------------------------------------------------------------- Half Guard. Sein linkes Bein steckt zwischen den Beinen des Unteren.
const halfTopLegs = { fL: leg([0.0, 0.08, -0.36], [0.06, 0.08, 0.04], 45), fR: leg([-0.36, 0.07, -0.2], [-0.36, 0.08, 0.2], 50) }
const halfBottomLegs = { fL: leg([-0.1, 0.1, 0.6], [0.16, 0.34, 0.42], 15), fR: leg([0.06, 0.2, 0.66], [-0.3, 0.32, 0.38], 20) }
const halfFlat = pair(mod(supine, {
  ...halfBottomLegs, pelvisRot: [-90, 0, 0, 6], neck: [8, -34, 0],
  L: hand('ribR', E, [0.8, -0.6, 0], 0.4), R: hand('shoulderL', E, [-1, -0.4, 0], 0.4),
}), mod(prone, {
  ...halfTopLegs, pelvis: [0, 0.31, 0], pelvisRot: [72, 4, 0], neck: [-14, 24, 0],
  R: hand('shoulderR', [0.08, 0.02, -0.09], [-1, 0.2, 0], 0.6, [0, 0, 1]), L: hand('scapR', [0, -0.02, 0], [1, 0.1, -0.2], 0.4, [0, 0, 1]),
}), [0.1, 0.22, 180])
const halfProtected = tweak(halfFlat, { L: hand('chest', [0.1, 0.03, 0.17], [1, -1, 0], 0.7), R: hand('chest', [-0.08, 0.05, 0.17], [-1, -1, 0], 0.7), neck: [20, 0, 0] }, { L: post(0.4, 0.5) })
const halfFrame = tweak(halfFlat, {
  pelvisRot: [-90, 0, 0, 34], pelvis: [-0.06, 0.14, 0], neck: [16, 8, 0],
  R: hand('throat', [0.03, -0.01, 0.04], [-1, -0.6, 0], 0.7, [0, 0, -1]), L: hand('hipR', E, [0.8, -0.6, 0], 0.4, [0, 0, -1]),
}, { pelvis: [0, 0.4, 0], pelvisRot: [56, 4, 0], L: post(0.42, 0.46), R: post(-0.34, 0.52) })
const halfShield = pair(mod(supine, {
  pelvis: [-0.08, 0.15, 0], pelvisRot: [-84, -8, 0, 58], spine: [26, 0, 0], neck: [10, 6, 0],
  fR: leg([0.02, -0.06, 0.1], [0.1, 0.5, 0.08], 0, 'hipL'), fL: leg([-0.08, 0.1, 0.58], [0.26, 0.14, 0.42], 20),
  L: hand('wristR', E, [0.6, -1, 0], 0.8), R: hand('shoulderL', E, [-0.8, -0.8, 0], 0.4, [0, 0, -1]),
}), mod(kneel, {
  fL: leg([0.02, 0.07, -0.32], [0.08, 0.08, 0.08], 50), fR: foot(-0.4, 0.02, 34),
  pelvis: [0, 0.46, 0], pelvisRot: [34, 0, 0], spine: [20, 0, 0], neck: [-22, 0, 0],
  L: hand('shoulderR', E, [0.8, -1, 0], 0.5, [0, 0, -1]), R: hand('kneeR', E, [-0.8, -0.8, 0], 0.6),
}), [0.1, 0.44, 180])
const halfUnder = pair(mod(supine, {
  pelvis: [-0.14, 0.15, 0], pelvisRot: [-70, -16, 0, 62], spine: [30, 0, 0], neck: [0, 0, 0],
  fL: leg([-0.04, 0.1, 0.62], [0.22, 0.16, 0.42], 15), fR: leg([0.04, 0.2, 0.64], [-0.2, 0.36, 0.4], 20),
  R: hand('scapL', [-0.04, -0.06, 0], [-1, 0, 0.2], 0.4, [0, 0, 1]), L: hand('root', [0.3, 0.04, -0.36], [0.6, -1, -0.4], 0.3, [0, -1, 0]),
}), mod(prone, {
  ...halfTopLegs, pelvis: [0, 0.38, 0], pelvisRot: [56, 0, 0], spine: [12, 0, 0], neck: [-10, -10, 0],
  L: hand('backMid', [0, 0, 0], [1, 0.3, 0], 0.4), R: post(-0.34, 0.5),
}), [0.12, 0.28, 180])
/** Beide auf den Knien, Hüfte an Hüfte. Spieler an seiner linken Seite. */
const dogfight = pair(mod(kneel, {
  pelvis: [0, 0.46, 0.04], pelvisRot: [26, 0, 0], spine: [20, 0, 0], neck: [-14, 10, 0],
  R: hand('lowBackR', [0, 0.06, -0.01], [-1, 0, 0], 0.5, [0, 0, 1]), L: hand('kneeL', [0, 0.03, 0], [0.8, -0.8, 0], 0.7),
  fL: leg([0.2, 0.06, -0.28], [0.28, 0.07, 0.12], 55), fR: leg([-0.16, 0.06, -0.3], [-0.16, 0.07, 0.12], 55),
}), mod(kneel, {
  pelvis: [0, 0.46, 0], pelvisRot: [30, 0, -8], spine: [18, 0, -4], neck: [-18, 0, 0],
  L: hand('tricepR', [0, 0, 0], [1, 0.4, -0.2], 0.6), R: post(-0.22, 0.48),
  fL: leg([0.12, 0.06, -0.32], [0.2, 0.07, 0.08], 55), fR: foot(-0.36, 0.2, 30),
}), [0.02, 0.42, 74])
const halfCross = tweak(halfShield, {
  pelvisRot: [-90, 0, 0, 26], neck: [8, -28, 0], fR: leg([0.06, 0.2, 0.64], [-0.28, 0.36, 0.36], 20), R: hand('bicepL', E, [-0.8, -1, 0], 0.4),
}, {
  ...halfTopLegs, pelvis: [0, 0.36, 0], pelvisRot: [60, 4, 0], spine: [8, 0, 0], root: [0.1, 0.3, 180],
  R: hand('shoulderR', [0.08, 0.02, -0.09], [-1, 0.2, 0], 0.6, [0, 0, 1]), L: hand('scapR', [0, -0.02, 0], [1, 0.1, -0.2], 0.4, [0, 0, 1]),
})
const halfStepped = tweak(halfFlat, { pelvisRot: [-90, 0, 0, 0] }, { pelvis: [0, 0.36, 0], fL: leg([0.06, 0.3, -0.24], [0.16, 0.3, 0.1], 20) })

// ---------------------------------------------------------------- Side Control. Der Obere liegt links vom Unteren.
const sideBottom = mod(supine, {
  neck: [8, 10, 0], L: hand('chest', [0.22, -0.16, 0.14], [1, -1, 0], 0.4), R: hand('scapL', [0, -0.06, 0], [-1, 0, 0], 0.3),
})
const sideTop = mod(prone, {
  pelvis: [0, 0.27, 0], pelvisRot: [76, 0, 0], spine: [6, 0, 0], neck: [-16, 24, 0],
  fL: leg([0.3, 0.07, -0.36], [0.32, 0.07, 0.06], 50), fR: leg([-0.26, 0.07, -0.42], [-0.28, 0.07, -0.02], 50),
})
const SC: [number, number, number] = [0.47, -0.32, -90]
const side = pair(sideBottom, mod(sideTop, {
  R: hand('shoulderR', [0.07, 0.02, -0.09], [-1, 0.2, -0.2], 0.5, [0, 0, 1]), L: hand('hipR', [-0.04, 0, -0.06], [1, 0, -0.3], 0.3),
}), SC)
const sideControl = tweak(side, { neck: [4, -36, 0], R: hand('root', [-0.5, 0.05, -0.62], [-1, 0, 0], 0.3) }, {
  pelvis: [0, 0.24, 0.02], L: hand('scapR', [0, -0.02, 0], [1, 0.1, -0.2], 0.4, [0, 0, 1]),
})
const sideProtected = tweak(side, { neck: [22, 14, 0], L: hand('chest', [0.1, 0.03, 0.17], [1, -1, 0], 0.7), R: hand('chest', [-0.08, 0.05, 0.17], [-1, -1, 0], 0.7) }, { R: post(-0.3, 0.52), L: post(0.34, 0.56) })
const sideFrames = tweak(side, {
  pelvisRot: [-90, 0, 0, 22], neck: [16, 14, 0],
  R: hand('throat', [0.02, -0.02, 0.04], [-0.8, -0.8, 0], 0.7, [0, 0, -1]), L: hand('hipL', [0, 0, 0.02], [0.8, -0.8, 0], 0.5, [0, 0, -1]),
}, { pelvis: [0, 0.36, 0], pelvisRot: [64, 0, 0], neck: [-24, 0, 0], R: post(-0.28, 0.56), L: post(0.34, 0.56) })
const sideSpace = tweak(sideFrames, {
  pelvis: [-0.16, 0.14, 0.04], pelvisRot: [-88, 14, 0, 46],
  fL: leg([0.24, 0.3, 0.16], [0.2, 0.46, -0.06], 10), fR: leg([-0.2, 0.08, 0.42], [-0.3, 0.4, 0.2], 10),
}, { root: [0.56, -0.3, -90], pelvis: [0, 0.42, 0], pelvisRot: [56, 0, 0] })
const americana = tweak(sideControl, {
  L: hand('root', [0.36, 0.05, -0.74], [1, -0.4, -0.2], 0.3), R: hand('scapL', [0, -0.06, 0], [-1, 0, 0], 0.3), neck: [6, -20, 0],
}, { root: [0.48, -0.36, -90], R: hand('wristL', [0, 0, 0], [-1, 0, -0.2], 0.9), L: hand('own.wristR', E, [1, 0.2, 0], 0.9), neck: [-10, 10, 0] })
const americanaTap = tweak(americana, { L: hand('root', [0.42, 0.05, -0.52], [1, 0.2, -0.2], 0.3), neck: [-6, -10, 0] })
/** Kimura am entfernten Arm */
const kimuraSide = tweak(sideControl, {
  R: hand('root', [-0.34, 0.16, -0.14], [-1, 0.2, -0.2], 0.3), neck: [10, 10, 0],
}, { L: hand('wristR', E, [1, 0.2, 0], 0.9), R: hand('own.wristL', E, [-1, 0.2, 0], 0.9), neck: [-12, 0, 0] })
const kimuraSideTap = tweak(kimuraSide, { pelvisRot: [-90, 0, 0, 24], R: hand('root', [-0.18, 0.12, 0.02], [-1, 0.6, -0.4], 0.3), neck: [-4, 20, 0] }, { pelvis: [0, 0.32, 0.04] })
const kesa = pair(mod(sideBottom, {
  pelvisRot: [-90, 0, 0, 10], neck: [26, 14, 0], L: hand('ribL', E, [1, -0.4, 0], 0.4), R: hand('shoulderR', [0, 0, 0], [-1, -0.4, 0], 0.3),
}), mod(seated, {
  pelvis: [0, 0.15, 0], pelvisRot: [-4, 0, -12], spine: [24, -10, -8], neck: [-4, -20, 0],
  fR: leg([-0.16, 0.08, 0.66], [-0.22, 0.3, 0.36], 15), fL: leg([0.5, 0.08, -0.12], [0.42, 0.16, 0.22], 25),
  R: hand('nape', [0.04, 0.0, 0.0], [-1, 0, -0.3], 0.7, [0, 0, 1]), L: hand('tricepL', E, [1, -0.6, 0], 0.8),
}), [0.3, -0.3, -128])
const northSouth = pair(mod(supine, {
  neck: [4, 0, 0], L: hand('ribR', [0, 0, 0], [1, -0.6, 0], 0.4), R: hand('ribL', [0, 0, 0], [-1, -0.6, 0], 0.4),
}), mod(prone, {
  pelvis: [0, 0.3, 0], pelvisRot: [78, 0, 0], spine: [2, 0, 0], neck: [-10, 20, 0],
  L: hand('ribL', [0.03, 0, -0.06], [1, 0, -0.4], 0.5), R: hand('ribR', [-0.03, 0, -0.06], [-1, 0, -0.4], 0.5),
  fL: leg([0.36, 0.07, -0.36], [0.34, 0.07, 0.06], 50), fR: leg([-0.36, 0.07, -0.36], [-0.34, 0.07, 0.06], 50),
}), [0, -0.98, 0])
const kob = pair(mod(sideBottom, {
  L: hand('kneeL', [0, 0.02, 0], [1, -0.8, 0], 0.4, [0, 0, -1]), R: hand('kneeL', [0.02, -0.03, 0], [-0.8, -1, 0], 0.4), neck: [18, 10, 0],
}), mod(kneel, {
  pelvis: [0, 0.6, 0.06], pelvisRot: [22, 0, 0], spine: [18, 0, 0], neck: [-10, 0, 0],
  fL: leg([0.1, 0.27, -0.02], [0.06, 0.32, 0.42], 45), fR: foot(-0.46, 0.16, 30),
  R: hand('collarL', [0, 0.04, 0], [-0.6, -1, 0], 0.95, [0, 0, -1]), L: hand('hipR', [0, 0.02, 0.0], [0.8, -0.8, 0], 0.8),
}), [0.44, -0.08, -90])
/** Arm des Unteren gestreckt, Beine des Oberen über Brust und Gesicht. Beide liegen quer zueinander. */
const armbar = pair(mod(supine, {
  neck: [10, 0, 0], L: hand('chestMid', [0, 0.06, 0.06], [0.4, 0.3, -1], 0.4), R: hand('own.wristL', [0, -0.08, 0], [-1, -0.6, 0], 0.7),
}), mod(supine, {
  pelvis: [0, 0.16, 0], pelvisRot: [-84, 0, 0], spine: [6, 0, 0], neck: [24, 0, 0],
  fL: leg([0.16, 0.16, 0.62], [0.17, 0.5, 0.36], 15), fR: leg([-0.14, 0.12, 0.6], [-0.15, 0.5, 0.36], 15),
  L: hand('wristL', [0, 0, 0.0], [0.8, -1, 0], 0.9), R: hand('wristL', [0, -0.06, 0], [-0.8, -1, 0], 0.9),
}), [0.36, -0.46, -90])
const armbarTap = tweak(armbar, {}, { pelvis: [0, 0.26, 0.02], pelvisRot: [-96, 0, 0], spine: [-12, 0, 0] })
const baseball = tweak(kob, { L: hand('wristR', E, [1, -0.8, 0], 0.5), R: hand('wristL', E, [-0.8, -1, 0], 0.5), neck: [24, 0, 0] }, {
  pelvis: [0, 0.44, 0], pelvisRot: [56, 0, 0], spine: [26, 0, 0], neck: [-6, 0, 0], R: hand('collarL', [-0.02, 0.1, -0.03], [-1, 0, 0], 1, [0, 0, 1]), L: hand('collarR', [0.02, 0.1, -0.02], [1, 0, 0], 1, [0, 0, 1]),
})
const sideArmTriangle = tweak(sideControl, { R: hand('root', [-0.02, 0.36, -0.86], [-0.2, 0.4, 1], 0.3), neck: [10, -10, 0] }, {
  root: [0.42, -0.4, -90], R: hand('shoulderR', [0.02, 0.04, -0.08], [-1, 0.2, -0.2], 0.6), L: hand('own.wristR', E, [1, 0, 0], 0.9), neck: [16, 0, 0],
})

// ---------------------------------------------------------------- Mount
const mountTopLegs = { fL: leg([0.2, 0.07, -0.26], [0.34, 0.07, 0.14], 55), fR: leg([-0.2, 0.07, -0.26], [-0.34, 0.07, 0.14], 55) }
const mountLow = pair(mod(supine, {
  neck: [18, 0, 0], L: hand('chest', [0.15, -0.06, 0.2], [1, -1, 0], 0.5), R: hand('chest', [-0.15, -0.06, 0.2], [-1, -1, 0], 0.5),
}), mod(kneel, {
  ...mountTopLegs, pelvis: [0, 0.37, 0], pelvisRot: [38, 0, 0], spine: [22, 0, 0], neck: [-22, 0, 0], L: post(0.36, 0.62), R: post(-0.36, 0.62),
}), [0, -0.1, 180])
const mountStable = tweak(mountLow, {
  neck: [4, 20, 0], L: hand('root', [0.42, 0.07, -0.84], [1, -0.6, -0.2], 0.3), R: hand('root', [-0.42, 0.07, -0.84], [-1, -0.6, -0.2], 0.3),
}, {
  pelvis: [0, 0.33, 0], pelvisRot: [60, 0, 0], spine: [12, 0, 0], neck: [-18, 20, 0], R: hand('wristL', E, [-1, 0.2, -0.3], 0.9), L: hand('wristR', E, [1, 0.2, -0.3], 0.9),
  fL: leg([0.16, 0.09, -0.34], [0.34, 0.08, 0.06], 30), fR: leg([-0.16, 0.09, -0.34], [-0.34, 0.08, 0.06], 30),
})
const mountFrames = tweak(mountLow, {
  neck: [22, 0, 0], L: hand('hipR', [0, 0, 0.02], [0.8, -1, 0], 0.4, [0, 0, -1]), R: hand('hipL', [0, 0, 0.02], [-0.8, -1, 0], 0.4, [0, 0, -1]),
}, { pelvisRot: [26, 0, 0], spine: [16, 0, 0], L: hand('root', [0.3, 0.5, 0.5], [1, -0.6, 0], 0.4), R: hand('root', [-0.3, 0.5, 0.5], [-1, -0.6, 0], 0.4) })
const mountHigh = pair(mod(supine, {
  neck: [22, 0, 0], L: hand('thighR', [0, 0.1, 0.08], [1, 0, -0.6], 0.4), R: hand('thighL', [0, 0.1, 0.08], [-1, 0, -0.6], 0.4),
}), mod(kneel, {
  pelvis: [0, 0.4, 0], pelvisRot: [22, 0, 0], spine: [20, 0, 0], neck: [0, 0, 0],
  fL: leg([0.2, 0.07, -0.24], [0.3, 0.08, 0.18], 55), fR: leg([-0.2, 0.07, -0.24], [-0.3, 0.08, 0.18], 55),
  L: hand('wristR', E, [0.8, -0.8, 0], 0.8), R: hand('nape', [0.03, 0.02, 0], [-1, -0.2, 0], 0.5, [0, 0, 1]),
}), [0, -0.34, 180])
const upaReady = tweak(mountLow, {
  neck: [14, 14, 0], L: hand('tricepR', [0, 0, 0], [1, -0.6, 0], 0.8), R: hand('wristR', [0, 0, 0], [-0.8, -1, 0], 0.9),
  fL: leg([0.36, 0.08, 0.26], [0.36, 0.46, 0.2], 5), fR: leg([-0.2, 0.08, 0.3], [-0.22, 0.5, 0.2], 5),
}, { R: hand('chestMid', [0.06, 0.02, 0.03], [-1, -0.4, 0], 0.3), L: post(0.4, 0.56) })
const upaMid = pair(mod(supine, {
  pelvis: [0.06, 0.4, 0], pelvisRot: [-96, 0, 0, 62], spine: [-14, 0, 0], neck: [-10, 20, 0],
  L: hand('tricepR', E, [1, -0.6, 0], 0.8), R: hand('wristR', E, [-0.8, -1, 0], 0.9),
  fL: leg([0.34, 0.08, 0.3], [0.36, 0.4, 0.2], 5), fR: leg([-0.2, 0.08, 0.32], [-0.2, 0.5, 0.2], 5),
}), mod(kneel, {
  ...mountTopLegs, pelvis: [-0.3, 0.46, 0], pelvisRot: [30, 0, -70], spine: [14, 0, 0], neck: [0, 0, -14], R: hand('chestMid', [0.06, 0.02, 0.03], [-1, -0.4, 0], 0.3), L: hand('root', [0.1, 0.8, 0.4], [1, 0, 0], 0.2),
}), [0.1, -0.06, 180])
/** Ein Knie neben dem Kopf, ein Schienbein unter dem Arm, sein linker Arm isoliert */
const sMount = pair(mod(supine, {
  pelvisRot: [-90, 0, 0, -18], neck: [10, 20, 0], L: hand('chestMid', [0.02, -0.04, 0.05], [0.6, 0.2, -1], 0.5), R: hand('own.wristL', [0, -0.06, 0], [-1, -0.6, 0], 0.7),
}), mod(kneel, {
  pelvis: [0, 0.36, 0], pelvisRot: [6, 0, 0], spine: [20, 0, 0], neck: [0, 0, 0],
  fR: leg([-0.1, 0.1, -0.26], [-0.28, 0.1, 0.16], 45), fL: leg([0.02, 0.12, 0.4], [0.36, 0.16, 0.26], 45),
  L: hand('wristL', E, [0.8, -1, 0], 0.9), R: hand('sleeveL', E, [-0.8, -1, 0], 0.9),
}), [0.08, -0.4, 222])
const mountAmericana = tweak(mountLow, { L: hand('root', [0.44, 0.05, -0.72], [1, -0.5, -0.2], 0.3), neck: [8, -16, 0] }, {
  pelvisRot: [56, 0, 0], spine: [14, 0, 0], R: hand('wristL', E, [-1, 0.1, -0.3], 0.9), L: hand('own.wristR', E, [1, 0.2, 0], 0.9),
})
const mountAmericanaTap = tweak(mountAmericana, { L: hand('root', [0.46, 0.05, -0.46], [1, 0.3, -0.2], 0.3), neck: [-6, -10, 0] })
const mountArmTriangle = tweak(mountLow, { R: hand('root', [0.06, 0.34, -0.8], [-0.2, 0.4, 1], 0.3), neck: [12, 14, 0] }, {
  pelvisRot: [64, 0, 0], spine: [14, 0, 0], neck: [18, 20, 0], R: hand('shoulderR', [0.04, 0.04, -0.08], [-1, 0.1, 0], 0.6), L: hand('own.wristR', E, [1, 0, 0], 0.9),
})
const mountChoke = tweak(mountLow, { L: hand('tricepR', E, [1, -0.8, 0], 0.5), R: hand('tricepL', E, [-1, -0.8, 0], 0.5), neck: [10, 0, 0] }, {
  pelvisRot: [58, 0, 0], spine: [20, 0, 0], neck: [10, 0, 0], R: hand('collarL', [0.02, 0.12, -0.05], [-1, 0.1, 0], 1, [0, 0, 1]), L: hand('collarR', [-0.02, 0.12, -0.05], [1, 0.1, 0], 1, [0, 0, 1]),
})
const ezekiel = tweak(mountChoke, {}, { R: hand('nape', [0.04, 0.02, 0], [-1, 0.1, 0], 0.6, [0, 0, 1]), L: hand('throat', [0, 0, 0.015], [1, 0.2, 0], 0.9, [0, -1, 0]), neck: [14, 20, 0] })

// ---------------------------------------------------------------- Rücken. Spieler = Angreifer hinten, beide schauen nach +z.
const backFront = mod(seated, {
  pelvis: [0, 0.15, 0], pelvisRot: [-44, 0, 0], spine: [30, 0, 0], neck: [12, 0, 0],
  fL: leg([0.24, 0.08, 0.56], [0.26, 0.44, 0.34], 10), fR: leg([-0.24, 0.08, 0.56], [-0.26, 0.44, 0.34], 10),
  L: hand('wristR', E, [0.8, -1, 0], 0.8), R: hand('sleeveR', [0, 0.02, 0], [-0.8, -1, 0], 0.8),
})
const backSeat = mod(seated, {
  pelvis: [0, 0.17, 0], pelvisRot: [-40, 0, 0], spine: [34, 0, 0], neck: [10, 0, 20],
  R: hand('armpitL', [-0.08, 0.0, 0.11], [-1, -0.2, 0], 0.6, [0, 0, -1]), L: hand('own.wristR', [0, 0, 0.02], [1, -0.6, 0], 0.85),
  fL: leg([0.4, 0.1, 0.46], [0.36, 0.36, 0.2], 10), fR: leg([-0.4, 0.1, 0.46], [-0.36, 0.36, 0.2], 10),
})
const hooksIn = { fL: leg([0.02, -0.04, 0.12], [0.44, 0.36, 0.36], 10, 'thighInL' as const), fR: leg([-0.02, -0.04, 0.12], [-0.44, 0.36, 0.36], 10, 'thighInR' as const) }
const BK: [number, number, number] = [0, 0.27, 0]
const backBelt = pair(backSeat, backFront, BK)
const backHooks = tweak(backBelt, hooksIn)
const backTriangle = tweak(backHooks, { fL: leg([-0.12, 0.02, 0.06], [0.4, 0.34, 0.4], 20, 'bellyR'), fR: leg([0.1, -0.22, 0.2], [-0.3, 0.4, 0.5], 20, 'bellyR') })
const backChokeReady = tweak(backHooks, { R: hand('shoulderL', [0, 0.0, 0.01], [-1, -0.2, 0.3], 0.6, [0, 0, -1]), L: hand('wristL', E, [1, -0.6, 0], 0.8), neck: [8, 0, 24] }, { neck: [-4, -14, 0], L: hand('root', [0.2, 0.44, 0.1], [0.8, -1, 0], 0.6) })
const rnc = tweak(backChokeReady, {
  pelvisRot: [-52, 0, 0], R: hand('own.bicepL', [0, 0.02, 0.02], [-1, -0.2, 0.4], 0.8), L: hand('nape', [0.0, 0.11, -0.02], [1, 0.1, 0], 0.4, [0, 0, 1]), neck: [12, 0, 22],
}, { pelvisRot: [-54, 0, 0], neck: [-10, 0, 0], R: hand('sleeveR', E, [-0.8, -1, 0], 0.8), L: hand('wristR', E, [0.8, -1, 0], 0.8) })
const backFlat = pair(mod(prone, {
  pelvis: [0, 0.34, 0], pelvisRot: [82, 0, 0], spine: [4, 0, 0], neck: [-12, 0, 16],
  R: hand('armpitL', [-0.06, 0.02, 0.1], [-1, 0, -0.2], 0.6), L: hand('own.wristR', [0, 0, 0.02], [1, -0.2, 0], 0.85),
  fL: leg([0.02, -0.16, -0.06], [0.36, 0.12, -0.3], 20, 'thighInL'), fR: leg([-0.02, -0.16, -0.06], [-0.36, 0.12, -0.3], 20, 'thighInR'),
}), mod(prone, {
  pelvis: [0, 0.12, 0], pelvisRot: [90, 0, 0], spine: [-4, 0, 0], neck: [-16, 30, 0],
  L: hand('root', [0.2, 0.05, 0.6], [1, 0, -0.5], 0.5), R: hand('root', [-0.2, 0.05, 0.6], [-1, 0, -0.5], 0.5),
  fL: leg([0.3, 0.07, -0.86], [0.24, 0.08, -0.44], 70), fR: leg([-0.3, 0.07, -0.86], [-0.24, 0.08, -0.44], 70),
}), [0, 0.06, 0])
const bowArrow = pair(mod(supine, {
  pelvis: [0, 0.15, 0], pelvisRot: [-70, 0, 0, 30], spine: [10, 0, 0], neck: [10, 0, 0],
  R: hand('collarL', [0.0, 0.1, -0.02], [-1, -0.4, -0.4], 1, [0, 0, 1]), L: hand('kneeL', E, [0.8, -0.6, 0], 0.9),
  fL: leg([0.0, 0.0, 0.1], [0.5, 0.46, 0.3], 15, 'bellyR'), fR: leg([0.0, 0.04, 0.02], [-0.3, 0.5, 0.2], 15, 'shoulderR'),
}), mod(backFront, {
  pelvis: [0, 0.18, 0], pelvisRot: [-64, 0, 0, -20], spine: [-6, 0, 0], neck: [-14, 10, 0],
  L: hand('wristR', E, [0.8, -1, 0], 0.7), R: hand('sleeveR', E, [-0.8, -1, 0], 0.7), fL: leg([0.3, 0.44, 0.2], [0.28, 0.5, 0.36], 10),
}), [0.04, 0.34, 40])
const backArmbar = pair(mod(supine, {
  pelvis: [0, 0.16, 0], pelvisRot: [-84, 0, 0], spine: [6, 0, 0], neck: [24, 0, 0],
  fL: leg([0.16, 0.16, 0.62], [0.17, 0.5, 0.36], 15), fR: leg([-0.14, 0.12, 0.6], [-0.15, 0.5, 0.36], 15),
  L: hand('wristL', E, [0.8, -1, 0], 0.9), R: hand('wristL', [0, -0.06, 0], [-0.8, -1, 0], 0.9),
}), mod(supine, {
  neck: [10, 0, 0], L: hand('chestMid', [0, 0.06, 0.06], [0.4, 0.3, -1], 0.4), R: hand('own.wristL', [0, -0.08, 0], [-1, -0.6, 0], 0.7),
}), [-0.46, 0.36, 90])
const backHandsSafe = tweak(backHooks, { R: hand('collarL', [0, -0.04, 0.03], [-1, -0.4, 0], 0.6) }, { neck: [24, 0, 0], L: hand('wristR', [0, 0, 0], [0.8, -1, 0], 0.95), R: hand('wristR', [0, -0.06, 0], [-0.8, -1, 0], 0.95), pelvisRot: [-52, 0, 0] })
const backSide = pair(mod(backSeat, {
  pelvisRot: [-78, 0, 0, 40], spine: [20, 0, 0], ...hooksIn, R: hand('collarL', [0, -0.04, 0.04], [-1, -0.4, 0], 0.6), L: hand('ribL', [0, 0, 0.08], [1, -0.6, 0], 0.5), neck: [6, 0, 0],
}), mod(backFront, {
  pelvis: [0, 0.16, 0], pelvisRot: [-84, 0, 0, 20], spine: [6, 0, 0], neck: [12, 0, 0], L: hand('wristR', E, [0.8, -1, 0], 0.95), R: hand('wristR', [0, -0.06, 0], [-0.8, -1, 0], 0.95),
}), [0.2, 0.2, 0])
const backHookFree = tweak(backSide, { fL: leg([0.36, 0.1, 0.5], [0.4, 0.3, 0.3], 10) }, { R: hand('own.kneeR', [0, 0, 0.02], [-0.8, -0.6, 0], 0.4), fR: leg([-0.1, 0.1, 0.6], [-0.16, 0.36, 0.34], 10) })

// ---------------------------------------------------------------- Turtle und Front Headlock. Spieler = Angreifer.
const turtlePose = pair(mod(kneel, {
  pelvis: [0, 0.46, 0], pelvisRot: [52, 0, 0], spine: [20, 0, 0], neck: [-12, 20, 0],
  R: hand('armpitR', [0, -0.06, 0.06], [-1, -0.2, 0], 0.5), L: hand('ribL', [0, -0.04, 0.06], [1, -0.4, 0], 0.5),
  fL: leg([0.24, 0.06, -0.26], [0.28, 0.07, 0.12], 55), fR: foot(-0.34, 0.1, 30),
}), turtle, [0.06, 0.34, 0])
const turtleBelt = tweak(turtlePose, { R: hand('armpitL', [-0.1, 0.02, 0.1], [-1, 0, 0], 0.6), L: hand('own.wristR', [0, 0, 0.02], [1, -0.4, 0], 0.85), pelvisRot: [66, 0, 0] })
const clock = tweak(turtlePose, { R: hand('collarL', [0, 0.1, -0.02], [-1, 0, 0], 1), L: hand('sleeveL', E, [1, -0.4, 0], 0.8), pelvis: [0.1, 0.5, 0.14], pelvisRot: [74, -24, 0] }, { neck: [34, 0, 0] })
const headlock = pair(mod(prone, {
  pelvis: [0, 0.52, -0.1], pelvisRot: [58, 0, 0], spine: [18, 0, 0], neck: [-14, 0, 0],
  R: hand('throat', [0.02, -0.02, 0.0], [-1, -0.2, 0], 0.8, [0, 1, 0]), L: hand('tricepR', E, [1, -0.4, 0], 0.8),
  fL: foot(0.26, -0.52, 20, 0, 44), fR: foot(-0.26, -0.56, 20, 0, 44),
}), mod(turtle, {
  pelvis: [0, 0.4, 0], pelvisRot: [74, 0, 0], spine: [16, 0, 0], neck: [14, 0, 0], L: post(0.26, 0.5), R: hand('thighL', [0, 0.06, 0.04], [-1, -0.2, 0], 0.5),
}), [0.02, 0.82, 180])
const headGuillotine = tweak(headlock, { pelvis: [0, 0.56, -0.02], pelvisRot: [30, 0, 0], spine: [34, 0, 0], neck: [10, 0, 0], R: hand('throat', [0.03, 0.01, 0.0], [-1, 0.5, 0], 0.9, [0, 1, 0]), L: hand('own.wristR', E, [1, 0.3, 0], 0.9), fL: leg([0.2, 0.06, -0.36], [0.24, 0.07, 0.04], 50), fR: foot(-0.3, 0.16, 24) }, { neck: [34, 0, 0] })
const darce = tweak(headlock, { R: hand('nape', [-0.02, 0, 0], [-1, 0, 0], 0.6), L: hand('own.wristR', E, [1, 0.2, 0], 0.9), pelvisRot: [66, 20, 0] }, { pelvisRot: [80, 0, 18], neck: [26, 0, 0], R: hand('root', [0.16, 0.14, 0.62], [-0.6, -1, 0], 0.4) })
const anaconda = tweak(headlock, { R: hand('armpitL', [0.06, -0.02, 0.04], [-1, 0, 0], 0.7), L: hand('own.wristR', E, [1, 0.2, 0], 0.9), pelvisRot: [66, -20, 0] }, { pelvisRot: [80, 0, -18], neck: [28, 0, 0], L: hand('root', [-0.1, 0.16, 0.62], [0.6, -1, 0], 0.4) })
const crucifix = pair(mod(seated, {
  pelvis: [0, 0.16, 0], pelvisRot: [-34, 0, 0], spine: [26, 0, 0], neck: [10, 0, 10],
  R: hand('shoulderR', [0.06, 0.02, 0.06], [-1, -0.2, 0], 0.6), L: hand('wristL', E, [1, -0.4, 0], 0.8),
  fL: leg([0, 0.0, 0.05], [0.4, 0.4, 0.36], 15, 'sleeveR'), fR: leg([0.02, -0.04, 0.07], [0.0, 0.46, 0.4], 15, 'wristR'),
}), mod(supine, {
  pelvis: [0, 0.16, 0], pelvisRot: [-70, 0, 0, 0], spine: [8, 0, 0], neck: [4, 0, 0],
  R: hand('root', [-0.5, 0.16, -0.1], [-1, -0.2, 0], 0.4), L: hand('root', [0.36, 0.5, -0.4], [1, 0, 0], 0.4),
}), [-0.1, 0.5, -60])
const crucifixChoke = tweak(crucifix, { R: hand('shoulderL', [0, 0.02, 0], [-1, -0.2, 0.3], 0.7), L: hand('own.wristR', E, [1, 0, 0], 0.9) }, { neck: [-8, 0, 0] })

// ---------------------------------------------------------------- Stand: Beine gefasst
const doubleLeg = pair(mod(kneel, {
  pelvis: [0, 0.5, 0.02], pelvisRot: [36, 0, 0], spine: [4, 0, 0], neck: [-26, -14, 0],
  fL: foot(0.22, 0.26, 10), fR: leg([-0.16, 0.06, -0.34], [-0.18, 0.08, 0.06], 55),
  L: hand('hamR', [0, 0.06, -0.02], [1, -0.4, 0.2], 0.6, [0, 0, 1]), R: hand('hamL', [0, 0.06, -0.02], [-1, -0.4, 0.2], 0.6, [0, 0, 1]),
}), mod(kneel, {
  pelvis: [0, 0.82, -0.08], pelvisRot: [36, 0, 0], spine: [24, 0, 0], neck: [-12, 0, 0],
  fL: foot(0.18, 0.04, 14), fR: foot(-0.18, -0.1, 24),
  L: hand('scapR', E, [1, -0.2, 0], 0.4, [0, 0, 1]), R: hand('scapL', E, [-1, -0.2, 0], 0.4, [0, 0, 1]),
}), [0.1, 0.5, 180])
const singleLeg = pair(mod(kneel, {
  pelvis: [0, 0.78, 0], pelvisRot: [24, 0, 0], spine: [16, 0, 0], neck: [-14, 20, 0],
  fL: foot(0.22, 0.12, 14), fR: foot(-0.22, -0.2, 30),
  R: hand('hamL', [0, 0.04, -0.02], [-1, -0.8, 0], 0.8, [0, 0, 1]), L: hand('hamL', [0, -0.06, -0.02], [1, -0.8, 0], 0.8, [0, 0, 1]),
}), mod(kneel, {
  pelvis: [0, 0.88, 0], pelvisRot: [16, 0, 0], spine: [16, 0, 0], neck: [-10, 0, 0],
  fL: leg([0.16, 0.36, 0.56], [0.16, 0.72, 0.4], 25), fR: foot(-0.12, -0.02, 20),
  L: hand('shoulderR', E, [1, -0.6, 0], 0.4, [0, 0, -1]), R: hand('nape', [0.02, 0.06, 0], [-1, -0.6, 0], 0.4),
}), [0.14, 0.58, 180])
const tripMid = pair(mod(kneel, {
  pelvis: [0, 0.72, 0.02], pelvisRot: [22, 0, 0], spine: [12, 0, 0], neck: [-8, 0, 12],
  fL: foot(0.2, -0.1, 10), fR: foot(-0.2, 0.3, 10, 0.1),
  R: hand('collarL', E, [-0.8, -1, 0], 0.9), L: hand('sleeveR', E, [0.8, -1, 0], 0.9),
}), mod(kneel, {
  pelvis: [0, 0.62, -0.1], pelvisRot: [-30, 0, 0], spine: [20, 0, 0], neck: [24, 0, 0],
  fL: leg([0.2, 0.3, 0.42], [0.2, 0.66, 0.3], 10), fR: foot(-0.2, 0.06, 20),
  L: hand('tricepR', E, [1, -0.8, 0], 0.5), R: hand('shoulderL', E, [-1, -0.8, 0], 0.5),
}), [0.06, 0.5, 180])
const liftMid = pair(mod(kneel, {
  pelvis: [0, 0.84, 0], pelvisRot: [-4, 0, 0], spine: [6, 0, 0], neck: [0, 10, 12],
  fL: foot(0.24, 0.06, 14), fR: foot(-0.24, -0.08, 22),
  R: hand('lowBackL', [-0.05, 0, -0.01], [-1, -0.3, 0.2], 0.75, [0, 0, 1]), L: hand('lowBackR', [0.05, 0.02, -0.03], [1, -0.3, 0.2], 0.75, [0, 0, 1]),
}), mod(kneel, {
  pelvis: [0, 1.08, 0], pelvisRot: [6, 0, 34], spine: [10, 0, 0], neck: [0, 0, 0],
  fL: leg([0.24, 0.5, -0.1], [0.24, 0.8, 0.2], 35), fR: leg([-0.14, 0.4, -0.1], [-0.14, 0.75, 0.2], 35),
  L: hand('shoulderR', E, [1, -0.1, -0.2], 0.4), R: hand('shoulderL', E, [-1, -0.1, -0.2], 0.4),
}), [0.1, 0.36, 180])
/** Absetzen in die Guard */
const pullMid = pair(mod(seated, {
  pelvis: [0, 0.34, 0.12], pelvisRot: [-34, 0, 0], spine: [34, 0, 0],
  R: hand('collarL', E, [-0.5, -1, -0.1], 0.95), L: hand('sleeveR', E, [0.5, -1, 0], 0.95),
  fL: foot(0.16, 0.34, 10), fR: leg([0, -0.02, 0.05], [-0.3, 0.6, 0.3], -10, 'hipL'),
}), mod(kneel, {
  pelvis: [0, 0.7, 0], pelvisRot: [34, 0, 0], spine: [26, 0, 0], neck: [-20, 0, 0], fL: foot(0.2, 0.1, 10), fR: foot(-0.2, -0.16, 24),
  L: hand('shoulderR', E, [0.8, -1, 0], 0.4), R: hand('bicepL', E, [-0.8, -1, 0], 0.4),
}), [0, 0.74, 180])
const granbyMid = pair(mod(kneel, {
  pelvis: [0, 0.5, 0], pelvisRot: [44, 0, 0], spine: [16, 0, 0], neck: [-14, 0, 0], L: hand('root', [0.3, 0.5, 0.5], [1, -0.4, 0], 0.4), R: hand('root', [-0.3, 0.5, 0.5], [-1, -0.4, 0], 0.4),
}), mod(supine, {
  pelvis: [0, 0.42, 0], pelvisRot: [150, 0, 0], spine: [56, 0, 0], neck: [40, 0, 0],
  fL: leg([0.3, 0.6, 0.2], [0.24, 0.8, 0.1], 10), fR: leg([-0.1, 0.7, 0.3], [-0.2, 0.85, 0.1], 10), L: post(0.36, 0.2), R: post(-0.36, 0.2),
}), [0.1, 0.5, 60])

const halfDarce = tweak(halfFlat, { pelvisRot: [-90, 0, 0, 34], neck: [14, 0, 0], R: hand('root', [0.1, 0.3, -0.6], [-0.4, -0.6, 0], 0.4) }, {
  neck: [14, 10, 0], L: hand('nape', [0.03, 0.01, 0], [1, 0.1, 0], 0.6), R: hand('own.wristL', E, [-1, 0.2, 0], 0.9),
})
const halfKimura = tweak(halfFlat, { R: hand('root', [-0.3, 0.2, -0.1], [-1, 0.5, -0.4], 0.3), neck: [4, 20, 0] }, {
  pelvisRot: [64, 8, 0], L: hand('wristR', E, [1, 0.2, 0], 0.9), R: hand('own.wristL', E, [-1, 0.2, 0], 0.9),
})
const nsKimura = tweak(northSouth, { L: hand('root', [0.34, 0.26, -0.24], [1, 0.3, -0.4], 0.3) }, {
  pelvis: [0, 0.36, 0], pelvisRot: [62, 0, 0], spine: [14, 0, 0], L: hand('wristL', E, [1, 0.1, 0], 0.9), R: hand('own.wristL', E, [-1, 0.2, 0], 0.9),
})
const shortChoke = tweak(backChokeReady, { R: hand('shoulderL', [-0.04, 0.02, 0.05], [-1, -0.2, 0.3], 0.8, [0, 0, -1]), L: hand('own.handR', [0, 0.01, 0], [1, -0.3, 0], 0.9), neck: [14, 0, 16] }, {
  neck: [30, 0, 0], R: hand('sleeveR', E, [-0.8, -1, 0], 0.8), L: hand('wristR', E, [0.8, -1, 0], 0.8),
})
const flatChoke = tweak(backFlat, { R: hand('own.bicepL', [0, 0.02, 0.02], [-1, -0.1, 0.4], 0.8), L: hand('nape', [0, 0.11, -0.02], [1, 0.2, 0], 0.4, [0, 0, 1]) }, { neck: [-28, 0, 0] })

const base: Record<string, PairPose> = {
  'half-darce': halfDarce, 'half-kimura': halfKimura, 'ns-kimura': nsKimura, 'armbar-far': mirror(armbarTap), 'short-choke': shortChoke, 'flat-choke': flatChoke,
  'cg-upright': upright, 'cg-grips': cgGrips, 'cg-grips-nogi': cgGripsNogi, 'cg-broken': broken, 'cg-head': headControl, 'cg-posted': posted,
  'cg-overhook': overhook, 'cg-collar': collarDeep, 'cg-choke': crossChoke, 'cg-angle': angle, 'tri-entry': triEntry, 'tri-locked': triLocked, 'tri-angle': triAngle, 'tri-tap': triTap,
  'armbar-guard': armbarGuard, omoplata, 'omoplata-tap': omoplataTap, 'kimura-guard': kimuraGrip, 'kimura-guard-tap': kimuraTap, 'guillotine-guard': guillotine, 'guillotine-tap': guillotineTap,
  'cg-knee': kneeMiddle, 'cg-stand': standInGuard,
  'og-legs': ogLegs, 'og-control': ogControl, 'torreando-mid': torreandoMid, 'knee-cut': kneeCut, 'knee-cut-locked': kneeCutLocked, 'leg-drag': legDrag, 'over-under': overUnder,
  butterfly, 'butterfly-nogi': butterflyNogi, 'butterfly-under': butterflyUnder, 'butterfly-ready': butterflyReady, 'sweep-mid': sweepMid,
  dlr, 'dlr-grips': dlrGrips, 'tripod-mid': tripodMid, spider, lasso, slx, ashi, 'ashi-locked': ashiLocked, 'ashi-tap': ashiTap, 'ashi-free': ashiFree,
  'half-flat': halfFlat, 'half-protected': halfProtected, 'half-frame': halfFrame, 'half-shield': halfShield, 'half-under': halfUnder, dogfight, 'half-cross': halfCross, 'half-stepped': halfStepped,
  side, 'side-control': sideControl, 'side-protected': sideProtected, 'side-frames': sideFrames, 'side-space': sideSpace, americana, 'americana-tap': americanaTap, 'kimura-side': kimuraSide, 'kimura-side-tap': kimuraSideTap,
  kesa, 'north-south': northSouth, kob, armbar, 'armbar-tap': armbarTap, baseball, 'side-arm-triangle': sideArmTriangle,
  'mount-low': mountLow, 'mount-stable': mountStable, 'mount-frames': mountFrames, 'mount-high': mountHigh, 'upa-ready': upaReady, 'upa-mid': upaMid, 's-mount': sMount,
  'mount-americana': mountAmericana, 'mount-americana-tap': mountAmericanaTap, 'mount-arm-triangle': mountArmTriangle, 'mount-choke': mountChoke, ezekiel,
  'back-belt': backBelt, 'back-hooks': backHooks, 'back-triangle': backTriangle, 'back-choke': backChokeReady, rnc, 'back-flat': backFlat, 'bow-arrow': bowArrow, 'back-armbar': backArmbar,
  'back-safe': backHandsSafe, 'back-side': backSide, 'back-hook-free': backHookFree,
  turtle: turtlePose, 'turtle-belt': turtleBelt, clock, headlock, 'head-guillotine': headGuillotine, darce, anaconda, crucifix, 'crucifix-choke': crucifixChoke,
  'double-leg': doubleLeg, 'single-leg': singleLeg, 'trip-mid': tripMid, 'lift-mid': liftMid, 'pull-mid': pullMid, 'granby-mid': granbyMid,
}

export const groundPoses: Record<string, PairPose> = Object.fromEntries(
  Object.entries(base).flatMap(([k, p]) => [[k, p], [`${k}~`, swap(p)]]),
)
