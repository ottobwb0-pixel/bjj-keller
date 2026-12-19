import { groundPoses } from './ground-poses.ts'
import type { FighterPose, FootSpec, HandSpec, PairPose, Vec3 } from './types.ts'

/*
 * Koordinaten je Figur: +x = eigene linke Seite, +y = oben, +z = Blickrichtung. Meter und Grad.
 * Der Spieler steht bei (0,0) und schaut nach +z. Der Gegner steht bei root.
 */

const hand = (ref: HandSpec['ref'], at: Vec3, pole: Vec3, curl: number, palm?: Vec3): HandSpec => ({ ref, at, pole, curl, palm })
const foot = (x: number, z: number, out: number, y = 0, heel = 0, pole?: Vec3): FootSpec => ({ at: [x, y, z], out, heel, pole })

/** Athletischer Grundstand: Knie weich, Hüfte zurück, Hände vorne */
const stance: FighterPose = {
  root: [0, 0, 0],
  pelvis: [0, 0.87, -0.04],
  pelvisRot: [14, -8, 0],
  spine: [16, 6, 0],
  neck: [-22, 4, 0],
  hands: {
    L: hand('root', [0.2, 1.26, 0.45], [0.55, -1, -0.2], 0.25, [-0.35, -0.55, 0.7]),
    R: hand('root', [-0.2, 1.2, 0.38], [-0.55, -1, -0.2], 0.25, [0.35, -0.55, 0.7]),
  },
  feet: { L: foot(0.16, 0.17, 8), R: foot(-0.17, -0.2, 38, 0, 8) },
}

const pose = (base: FighterPose, change: Partial<FighterPose>): FighterPose => ({ ...base, ...change })
const at = (p: FighterPose, root: Vec3): FighterPose => ({ ...p, root })

const gripPlayer = pose(stance, {
  pelvis: [0, 0.88, -0.07],
  spine: [17, 4, 0],
  hands: {
    R: hand('collarL', [0, 0, 0.015], [-0.5, -1, -0.1], 0.95, [0.2, 0, -1]),
    L: hand('sleeveR', [0, 0, 0], [0.5, -1, 0], 0.95, [0, 0.2, -1]),
  },
})
/** Er hält spiegelbildlich dagegen, zieht aber nicht */
const gripOpponent = pose(stance, {
  pelvis: [0, 0.88, -0.08],
  spine: [17, 0, 0],
  hands: {
    R: hand('collarL', [0.01, -0.05, 0.015], [-0.8, -1, -0.1], 0.95, [0.2, 0, -1]),
    L: hand('sleeveR', [0, 0, 0], [0.8, -1, 0], 0.95, [0, 0.2, -1]),
  },
})

const tiePlayer = pose(gripPlayer, {
  hands: {
    R: hand('nape', [0, 0, 0], [-0.4, -1, 0.1], 0.55, [0, -0.2, 1]),
    L: hand('wristR', [0, 0, 0], [0.5, -1, 0], 0.9),
  },
})
const tieOpponent = pose(gripOpponent, {
  hands: {
    R: hand('root', [-0.17, 1.02, 0.34], [-0.6, -1, 0], 0.4),
    L: hand('tricepR', [0, 0, -0.03], [0.6, -1, 0], 0.25, [0, 0, 1]),
  },
})

/** Nach vorne auf die Zehen gezogen, ein Fuß verliert den Halt */
const offbalanceOpponent = (src: FighterPose): FighterPose => pose(src, {
  pelvis: [0.03, 0.9, 0.06],
  pelvisRot: [26, -6, 5],
  spine: [24, 6, 4],
  neck: [-26, 0, 0],
  feet: { L: foot(0.13, 0.1, 8, 0, 34), R: foot(-0.16, -0.42, 25, 0.1, 42) },
})
const offbalancePlayer = (src: FighterPose): FighterPose => pose(src, {
  pelvis: [0, 0.8, -0.17],
  pelvisRot: [8, -14, 0],
  spine: [12, 10, 0],
  neck: [-14, 6, 0],
  feet: { L: foot(0.18, 0.15, 5), R: foot(-0.2, -0.34, 42) },
})

const clinchPlayer = pose(stance, {
  pelvis: [0, 0.86, 0],
  pelvisRot: [5, 8, 3],
  spine: [7, 6, 6],
  neck: [2, -2, 22],
  hands: {
    R: hand('scapL', [0, 0, -0.01], [-0.9, -0.6, 0.2], 0.2, [0, 0, 1]),
    L: hand('tricepR', [0, 0, -0.005], [0.6, -1, 0], 0.6, [0, 0, 1]),
  },
  // Rechter Fuß außen neben seinem, linker Fuß zwischen seinen Beinen
  feet: { L: foot(0.15, -0.1, 16), R: foot(-0.31, 0.06, 14) },
})
const clinchOpponent = pose(stance, {
  pelvis: [0, 0.87, -0.05],
  pelvisRot: [7, 0, 3],
  spine: [8, -4, 5],
  neck: [0, 6, 20],
  hands: {
    L: hand('scapR', [-0.03, 0.02, -0.02], [1, 0.1, -0.1], 0.25, [0, 0, 1]),
    R: hand('bicepL', [0, 0, 0.005], [-0.6, -1, 0], 0.5, [0, 0, -1]),
  },
  feet: { L: foot(0.2, 0.08, 18), R: foot(-0.2, -0.2, 35, 0, 8) },
})

const bodylockPlayer = pose(clinchPlayer, {
  pelvis: [0, 0.8, 0.02],
  pelvisRot: [8, 0, 3],
  spine: [8, 0, 6],
  neck: [2, 6, 22],
  hands: {
    R: hand('lowBackL', [-0.05, 0, -0.01], [-1, -0.3, 0.2], 0.75, [0, 0, 1]),
    L: hand('lowBackR', [0.05, 0.02, -0.035], [1, -0.3, 0.2], 0.75, [0, 0, 1]),
  },
})
const bodylockOpponent = pose(clinchOpponent, {
  pelvisRot: [0, 0, 3],
  spine: [7, 0, 5],
  neck: [2, 4, 18],
  hands: {
    L: hand('shoulderR', [0, 0, 0], [1, -0.1, -0.2], 0.4),
    R: hand('shoulderL', [0, 0, 0], [-1, -0.1, -0.2], 0.4),
  },
})

const shotPlayer = pose(stance, {
  pelvis: [0, 0.6, -0.14],
  pelvisRot: [30, -6, 0],
  spine: [12, 4, 0],
  neck: [-34, 2, 0],
  hands: {
    L: hand('root', [0.17, 0.74, 0.46], [0.5, -1, -0.3], 0.15, [-0.5, -0.2, 0.8]),
    R: hand('root', [-0.17, 0.7, 0.42], [-0.5, -1, -0.3], 0.15, [0.5, -0.2, 0.8]),
  },
  feet: { L: foot(0.17, 0.2, 10), R: foot(-0.19, -0.3, 30, 0, 28) },
})

const backPlayer = pose(stance, {
  pelvis: [-0.02, 0.78, 0.02],
  pelvisRot: [14, 0, 0],
  spine: [14, 0, 0],
  neck: [-8, -26, 8],
  hands: {
    R: hand('bellyR', [0.07, 0, 0.02], [-1, -0.4, 0], 0.8, [0, 0, -1]),
    L: hand('bellyL', [-0.06, 0.02, 0.05], [1, -0.4, 0], 0.8, [0, 0, -1]),
  },
  feet: { L: foot(0.24, 0.0, 18), R: foot(-0.24, -0.2, 28) },
})
/** Er verteidigt: Hände auf den Griff, Hüfte nach vorne */
const backOpponent = pose(stance, {
  pelvis: [0, 0.86, 0],
  pelvisRot: [16, 0, 0],
  spine: [16, 0, 0],
  neck: [-14, 0, 0],
  hands: {
    L: hand('root', [0.12, 1.0, 0.27], [1, -0.5, -0.3], 0.7, [0, -0.2, -1]),
    R: hand('root', [-0.12, 0.98, 0.27], [-1, -0.5, -0.3], 0.7, [0, -0.2, -1]),
  },
  feet: { L: foot(0.17, 0.12, 14), R: foot(-0.17, -0.02, 18) },
})

const GRIP_DIST = 0.86

export const poses: Record<string, PairPose> = {
  ...groundPoses,
  neutral: { player: stance, opponent: at(stance, [0, 1.35, 180]) },
  'grips-gi': { player: gripPlayer, opponent: at(gripOpponent, [0, GRIP_DIST, 180]) },
  'grips-nogi': { player: tiePlayer, opponent: at(tieOpponent, [0, 0.8, 180]) },
  offbalance: { player: offbalancePlayer(gripPlayer), opponent: at(offbalanceOpponent(gripOpponent), [0, 0.95, 180]) },
  'offbalance-nogi': { player: offbalancePlayer(tiePlayer), opponent: at(offbalanceOpponent(tieOpponent), [0, 0.9, 180]) },
  clinch: { player: clinchPlayer, opponent: at(clinchOpponent, [0.16, 0.42, 180]) },
  bodylock: { player: bodylockPlayer, opponent: at(bodylockOpponent, [0.14, 0.36, 180]) },
  shot: { player: shotPlayer, opponent: at(stance, [0, 1.2, 180]) },
  back: { player: backPlayer, opponent: at(backOpponent, [0, 0.38, 0]) },

  // Zwischenposen
  'go-behind-mid': {
    player: pose(backPlayer, {
      pelvis: [0, 0.7, 0.02],
      neck: [6, 10, -10],
      hands: {
        R: hand('lowBack', [0, 0, 0], [-1, -0.4, 0], 0.6),
        L: hand('bellyL', [0, 0, 0.02], [1, -0.4, 0], 0.5),
      },
    }),
    opponent: at(pose(clinchOpponent, {
      hands: {
        L: hand('root', [0.34, 1.3, 0.2], [1, -0.2, -0.3], 0.3),
        R: hand('root', [-0.2, 1.05, 0.3], [-0.6, -1, 0], 0.4),
      },
    }), [0.1, 0.44, 90]),
  },
  'arm-drag-mid': {
    player: pose(stance, {
      pelvis: [0, 0.82, 0],
      pelvisRot: [12, 18, 0],
      hands: {
        R: hand('tricepR', [0, 0, -0.005], [-0.5, -1, 0], 0.6, [0, 0, 1]),
        L: hand('wristR', [0, 0, 0], [0.5, -1, 0], 0.9),
      },
    }),
    opponent: at(pose(stance, {
      pelvisRot: [20, 22, 0],
      hands: {
        R: hand('root', [0.06, 1.08, 0.46], [-0.6, -1, 0], 0.4),
        L: hand('root', [0.2, 1.0, 0.25], [0.6, -1, 0], 0.4),
      },
    }), [0.08, 0.56, -100]),
  },
}
