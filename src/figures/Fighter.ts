import { Bone, Color, Group, Matrix4, MeshStandardMaterial, Quaternion, Skeleton, SkinnedMesh, Vector3, type BufferGeometry } from 'three'
import type { AnchorId, FighterPose, GiMode, HandSpec } from '../data/types.ts'
import { buildBody, type BodyGeometry, type Look } from './body.ts'
import { clothMaterial } from './materials.ts'
import { anchors, ANKLE, B, bones } from './skeleton.ts'

const DEG = Math.PI / 180
const UP = new Vector3(0, 1, 0)
const SIDES = ['L', 'R'] as const
type Side = (typeof SIDES)[number]

export const ease = (t: number): number => t * t * (3 - 2 * t)
export const damp = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt)

/** Lebendigkeit, von außen gesteuert */
export interface Life {
  time: number
  phase: number
  /** Geschwindigkeit im eigenen Koordinatensystem, m/s */
  vx: number
  vz: number
  /** Zerren an den Griffen, 0 bis 1 */
  tug: number
}

interface Foot {
  planted: Vector3
  yaw: number
  from: Vector3
  fromYaw: number
  t: number
  pos: Vector3
  heel: number
}

interface HandGoal { pos: Vector3; pole: Vector3; palm: Vector3; palmWeight: number; curl: number }

// Wiederverwendete Hilfsobjekte, damit pro Bild kein Speicher anfällt
const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3(), v5 = new Vector3(), v6 = new Vector3()
const q1 = new Quaternion(), q2 = new Quaternion(), q3 = new Quaternion(), q4 = new Quaternion()
const m1 = new Matrix4()

/** Drehung, deren x-Achse auf dir und deren z-Achse möglichst auf normal zeigt */
function frame(dir: Vector3, normal: Vector3, out: Quaternion): Quaternion {
  v5.copy(normal).addScaledVector(dir, -normal.dot(dir)).normalize()
  v6.crossVectors(v5, dir)
  m1.makeBasis(dir, v6, v5)
  return out.setFromRotationMatrix(m1)
}
const euler = (pitch: number, yaw: number, roll: number, out: Quaternion): Quaternion => {
  out.setFromAxisAngle(UP, yaw * DEG)
  q4.setFromAxisAngle(v6.set(1, 0, 0), pitch * DEG)
  out.multiply(q4)
  q4.setFromAxisAngle(v6.set(0, 0, 1), roll * DEG)
  return out.multiply(q4)
}

interface Limb { upper: number; lower: number; end: number; a: number; b: number; restUpper: Quaternion; restLower: Quaternion }
function makeLimb(upper: string, lower: string, end: string, restPole: Vector3): Limb {
  const u = bones[B[upper]].pos, l = bones[B[lower]].pos, e = bones[B[end]].pos
  const du = l.clone().sub(u), dl = e.clone().sub(l)
  const a = du.length(), b = dl.length()
  const n = new Vector3().crossVectors(e.clone().sub(u), restPole).normalize()
  return {
    upper: B[upper], lower: B[lower], end: B[end], a, b,
    restUpper: frame(du.normalize(), n, new Quaternion()).invert(),
    restLower: frame(dl.normalize(), n, new Quaternion()).invert(),
  }
}

export class Fighter {
  readonly group = new Group()
  /** Standpunkt auf der Matte */
  readonly ground = new Vector3()
  yaw = 0

  private readonly boneObjs: Bone[]
  private readonly skeleton: Skeleton
  private readonly wp = bones.map((b) => b.pos.clone())
  private readonly wq = bones.map(() => new Quaternion())
  private readonly offsets = bones.map((b) => (b.parent < 0 ? b.pos.clone() : b.pos.clone().sub(bones[b.parent].pos)))
  private readonly arms: Record<Side, Limb>
  private readonly legs: Record<Side, Limb>
  private readonly feet: Record<Side, Foot>
  private readonly goals: Record<Side, HandGoal>
  private readonly geo: Partial<Record<GiMode, BodyGeometry>> = {}
  private meshes: SkinnedMesh[] = []
  private readonly headMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })
  private readonly skinMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })
  private readonly clothMat = clothMaterial()
  private readonly beltMat = new MeshStandardMaterial({ roughness: 0.85 })
  private placed = false
  private readonly look: Record<GiMode, Look>

  constructor(look: Record<GiMode, Look>, mode: GiMode) {
    this.look = look
    this.boneObjs = bones.map((b, i) => {
      const o = new Bone()
      o.name = b.name
      o.position.copy(this.offsets[i])
      return o
    })
    bones.forEach((b, i) => { if (b.parent >= 0) this.boneObjs[b.parent].add(this.boneObjs[i]) })
    this.group.add(this.boneObjs[0])
    this.group.updateMatrixWorld(true)
    this.skeleton = new Skeleton(this.boneObjs)

    const back = new Vector3(0, 0, -1), fwd = new Vector3(0, 0, 1)
    this.arms = { L: makeLimb('upperL', 'foreL', 'handL', back), R: makeLimb('upperR', 'foreR', 'handR', back) }
    this.legs = { L: makeLimb('thighL', 'shinL', 'footL', fwd), R: makeLimb('thighR', 'shinR', 'footR', fwd) }
    const foot = (): Foot => ({ planted: new Vector3(), yaw: 0, from: new Vector3(), fromYaw: 0, t: 1, pos: new Vector3(), heel: 0 })
    this.feet = { L: foot(), R: foot() }
    const goal = (): HandGoal => ({ pos: new Vector3(), pole: new Vector3(), palm: new Vector3(), palmWeight: 0, curl: 0 })
    this.goals = { L: goal(), R: goal() }
    this.setMode(mode)
  }

  setMode(mode: GiMode): void {
    for (const m of this.meshes) this.group.remove(m)
    const g = (this.geo[mode] ??= buildBody(this.look[mode], mode))
    const mesh = (geometry: BufferGeometry, material: MeshStandardMaterial): SkinnedMesh => {
      const m = new SkinnedMesh(geometry, material)
      m.bind(this.skeleton, new Matrix4())
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      this.group.add(m)
      return m
    }
    this.meshes = [mesh(g.head, this.headMat), mesh(g.skin, this.skinMat), mesh(g.cloth, this.clothMat), mesh(g.belt, this.beltMat)]
    this.meshes[3].visible = mode === 'gi'
  }

  setBelt(color: string): void { this.beltMat.color = new Color(color) }

  /** Kopf ausblenden, sein Schatten bleibt */
  hideHead(hidden: boolean): void {
    this.headMat.colorWrite = !hidden
    this.headMat.depthWrite = !hidden
  }

  get triangles(): number {
    return this.meshes.reduce((n, m) => n + (m.visible ? (m.geometry.index?.count ?? 0) / 3 : 0), 0)
  }

  bonePos(name: string): Vector3 { return this.wp[B[name]] }
  boneQuat(name: string): Quaternion { return this.wq[B[name]] }

  anchorPos(id: AnchorId, offset: readonly number[], out: Vector3): Vector3 {
    const a = anchors[id]
    out.copy(a.offset)
    out.x += offset[0]; out.y += offset[1]; out.z += offset[2]
    return out.applyQuaternion(this.wq[a.bone]).add(this.wp[a.bone])
  }

  /** Füße sofort unter den Körper setzen, z. B. nach einem Reset */
  resetFeet(): void { this.placed = false }

  // ---------------------------------------------------------------- Rumpf und Beine

  solveBody(a: FighterPose, b: FighterPose, t: number, life: Life, dt: number): void {
    const mix = (i: 0 | 1 | 2, k: 'pelvis' | 'pelvisRot' | 'spine' | 'neck'): number => a[k][i] + (b[k][i] - a[k][i]) * t
    const s = life.time + life.phase
    const breath = Math.sin(s * 1.9)
    const sway = Math.sin(s * 0.83) * 0.6 + Math.sin(s * 1.37 + 2) * 0.4
    const speed = Math.min(1, Math.hypot(life.vx, life.vz))
    const tug = life.tug * (Math.sin(s * 2.6) * 0.6 + Math.sin(s * 4.3 + 1) * 0.4)

    const yawQ = q1.setFromAxisAngle(UP, this.yaw)
    this.wp[0].set(
      mix(0, 'pelvis') + sway * 0.014,
      mix(1, 'pelvis') + breath * 0.003 - speed * 0.02,
      mix(2, 'pelvis') + Math.sin(s * 0.71 + 1) * 0.01 + tug * 0.018,
    ).applyQuaternion(yawQ).add(this.ground)

    euler(mix(0, 'pelvisRot') + life.vz * 5 + tug * 2, mix(1, 'pelvisRot') + sway * 2, mix(2, 'pelvisRot') - life.vx * 4, q2)
    this.wq[0].copy(yawQ).multiply(q2)

    const sp = [mix(0, 'spine') / 3, mix(1, 'spine') / 3, mix(2, 'spine') / 3]
    this.child('spine1', euler(sp[0], sp[1] - sway * 0.5, sp[2] - sway * 0.4, q2))
    this.child('spine2', euler(sp[0] - breath * 0.4, sp[1], sp[2] - sway * 0.4, q2))
    this.child('spine3', euler(sp[0] - breath * 0.9 - tug * 1.5, sp[1], sp[2], q2))
    this.child('neck', euler(mix(0, 'neck') * 0.5 + breath * 0.5, mix(1, 'neck') * 0.5, mix(2, 'neck') * 0.5, q2))
    this.child('head', euler(mix(0, 'neck') * 0.5 + breath * 0.4, mix(1, 'neck') * 0.5 + sway * 1.5, mix(2, 'neck') * 0.5, q2))
    for (const side of SIDES) this.child(`clav${side}`, q2.identity())

    this.solveFeet(a, b, t, life, dt)
  }

  private child(name: string, local: Quaternion): void {
    const i = B[name], p = bones[i].parent
    this.wq[i].copy(this.wq[p]).multiply(local)
    this.wp[i].copy(this.offsets[i]).applyQuaternion(this.wq[p]).add(this.wp[p])
  }

  private solveFeet(a: FighterPose, b: FighterPose, t: number, life: Life, dt: number): void {
    const speed = Math.hypot(life.vx, life.vz)
    for (const side of SIDES) {
      const fa = a.feet[side], fb = b.feet[side], f = this.feet[side]
      const other = this.feet[side === 'L' ? 'R' : 'L']
      const y = fa.at[1] + (fb.at[1] - fa.at[1]) * t
      const home = v1.set(fa.at[0] + (fb.at[0] - fa.at[0]) * t, 0, fa.at[2] + (fb.at[2] - fa.at[2]) * t)
        .applyAxisAngle(UP, this.yaw).add(this.ground)
      const homeYaw = this.yaw + (side === 'L' ? 1 : -1) * (fa.out + (fb.out - fa.out) * t) * DEG
      const heel = (fa.heel ?? 0) + ((fb.heel ?? 0) - (fa.heel ?? 0)) * t

      if (!this.placed) { f.planted.copy(home); f.yaw = homeYaw; f.t = 1 }

      const off = f.planted.distanceTo(home)
      const turn = Math.abs(wrap(homeYaw - f.yaw))
      if (y > 0.02) {
        // Angehobener Fuß folgt der Pose direkt
        f.planted.lerp(home, damp(14, dt)); f.yaw += wrap(homeYaw - f.yaw) * damp(14, dt); f.t = 1
      } else if (f.t >= 1 && (off > 0.13 || turn > 0.5) && (other.t >= 1 || off > 0.34)) {
        f.from.copy(f.planted); f.fromYaw = f.yaw; f.t = 0
      }
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / (speed > 0.8 ? 0.19 : 0.24))
        // Etwas vorausschreiten, damit die Füße beim Laufen nicht nachhängen
        v2.set(life.vx, 0, life.vz).applyAxisAngle(UP, this.yaw).multiplyScalar(0.12).add(home)
        const e = ease(f.t)
        f.planted.lerpVectors(f.from, v2, e)
        f.yaw = f.fromYaw + wrap(homeYaw - f.fromYaw) * e
      }
      const lift = f.t < 1 ? Math.sin(f.t * Math.PI) : 0
      f.heel += (heel + lift * 16 - f.heel) * damp(18, dt)

      // Ferse dreht um den Ballen
      const h = f.heel * DEG
      const ball = 0.115
      f.pos.set(0, ANKLE + y + lift * 0.055, 0)
      f.pos.y += Math.sin(h) * ball
      v3.set(0, 0, (1 - Math.cos(h)) * ball + Math.sin(h) * 0.05).applyAxisAngle(UP, f.yaw)
      f.pos.add(f.planted).add(v3)

      const leg = this.legs[side]
      this.child(`thigh${side}`, q2.identity())
      // Knie zeigt zwischen Fußrichtung und Becken
      const pole = v4.set(0, 0, 1).applyAxisAngle(UP, f.yaw)
      v3.set(side === 'L' ? 0.15 : -0.15, 0, 1).applyQuaternion(this.wq[0])
      pole.addScaledVector(v3, 0.8)
      const extra = (t < 0.5 ? fa : fb).pole
      if (extra) pole.set(extra[0], extra[1], extra[2]).applyAxisAngle(UP, this.yaw)
      this.solveLimb(leg, f.pos, pole)

      q2.setFromAxisAngle(UP, f.yaw)
      q3.setFromAxisAngle(v6.set(1, 0, 0), h)
      this.wq[leg.end].copy(q2).multiply(q3)
      this.child(`toe${side}`, q3.setFromAxisAngle(v6.set(1, 0, 0), -h))
    }
    this.placed = true
  }

  private solveLimb(l: Limb, target: Vector3, pole: Vector3): void {
    const s = this.wp[l.upper]
    const dir = v1.copy(target).sub(s)
    const d = Math.min((l.a + l.b) * 0.997, Math.max(Math.abs(l.a - l.b) + 0.03, dir.length()))
    dir.normalize()
    const n = v2.crossVectors(dir, pole).normalize()
    const side = v3.crossVectors(n, dir)
    const cos = (l.a * l.a + d * d - l.b * l.b) / (2 * l.a * d)
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos))
    const u = dir.clone().multiplyScalar(cos).addScaledVector(side, sin)
    this.wq[l.upper].copy(frame(u, n, q2)).multiply(l.restUpper)
    this.wp[l.lower].copy(s).addScaledVector(u, l.a)
    const end = v1.multiplyScalar(d).add(s)
    u.copy(end).sub(this.wp[l.lower]).normalize()
    this.wq[l.lower].copy(frame(u, n, q2)).multiply(l.restLower)
    this.wp[l.end].copy(end)
  }

  // ---------------------------------------------------------------- Arme

  /** Zielpunkte der Hände. Mehrfach aufrufbar, weil sich beide Figuren gegenseitig greifen. */
  solveArms(a: FighterPose, b: FighterPose, t: number, other: Fighter, life: Life): void {
    for (const side of SIDES) {
      const g = this.goals[side]
      this.handGoal(a.hands[side], b.hands[side], t, other, g)
      const s = life.time + life.phase + (side === 'L' ? 0 : 1.7)
      const free = (a.hands[side].ref === 'root' ? 1 - t : 0) + (b.hands[side].ref === 'root' ? t : 0)
      g.pos.y += Math.sin(s * 1.5) * 0.013 * free
      g.pos.x += Math.sin(s * 1.1) * 0.01 * free
      // Auf halbem Weg einen kleinen Bogen, damit die Hand nicht durch den Körper schneidet
      if (a.hands[side] !== b.hands[side]) g.pos.y += Math.sin(t * Math.PI) * 0.035

      // Schulter geht der Hand etwas nach
      const clav = B[`clav${side}`]
      const rest = v1.copy(bones[B[`upper${side}`]].pos).sub(bones[clav].pos).normalize().applyQuaternion(this.wq[B.spine3])
      const want = v2.copy(g.pos).sub(this.wp[clav]).normalize().lerp(rest, 0.8).normalize()
      this.wq[clav].setFromUnitVectors(rest, want).multiply(this.wq[B.spine3])
      const arm = this.arms[side]
      this.wp[arm.upper].copy(this.offsets[arm.upper]).applyQuaternion(this.wq[clav]).add(this.wp[clav])

      // Das Ziel beschreibt die Handfläche, die IK braucht das Handgelenk
      const wrist = v4.copy(g.pos).sub(this.wp[arm.upper])
      const reach = wrist.length()
      wrist.multiplyScalar(Math.max(0.12, reach - 0.075) / reach).add(this.wp[arm.upper])
      this.solveLimb(arm, wrist.clone(), v5.copy(g.pole).applyQuaternion(this.wq[B.spine3]).clone())
      this.solveHand(side, arm, g)
    }
  }

  private handGoal(a: HandSpec, b: HandSpec, t: number, other: Fighter, out: HandGoal): void {
    this.resolveHand(a, other, v1, v2)
    this.resolveHand(b, other, v3, v4)
    out.pos.lerpVectors(v1, v3, t)
    out.palm.lerpVectors(v2, v4, t)
    out.palmWeight = (a.palm ? 1 - t : 0) + (b.palm ? t : 0)
    out.pole.set(a.pole[0] + (b.pole[0] - a.pole[0]) * t, a.pole[1] + (b.pole[1] - a.pole[1]) * t, a.pole[2] + (b.pole[2] - a.pole[2]) * t)
    // Beim Umgreifen öffnet sich die Hand kurz
    const open = a !== b ? Math.sin(t * Math.PI) * 0.5 : 0
    out.curl = Math.max(0, a.curl + (b.curl - a.curl) * t - open)
  }

  private resolveHand(h: HandSpec, other: Fighter, pos: Vector3, palm: Vector3): void {
    const q = q1
    if (h.ref === 'root') {
      q.setFromAxisAngle(UP, this.yaw)
      pos.set(h.at[0], h.at[1], h.at[2]).applyQuaternion(q).add(this.ground)
    } else if (h.ref === 'chest') {
      q.copy(this.wq[B.spine3])
      pos.set(h.at[0], h.at[1], h.at[2]).applyQuaternion(q).add(this.wp[B.spine3])
    } else {
      other.anchorPos(h.ref, h.at, pos)
      q.copy(other.wq[anchors[h.ref].bone])
    }
    if (h.palm) palm.set(h.palm[0], h.palm[1], h.palm[2]).normalize().applyQuaternion(q)
    else palm.set(0, 0, 0)
  }

  private solveHand(side: Side, arm: Limb, g: HandGoal): void {
    const fore = this.wq[arm.lower], hand = this.wq[arm.end]
    const rest = v1.copy(bones[arm.end].pos).sub(bones[arm.lower].pos).normalize()
    const dir = v2.copy(rest).applyQuaternion(fore)
    hand.copy(fore)
    if (g.palmWeight > 0 && g.palm.lengthSq() > 0.01) {
      const restPalm = v3.set(rest.y * (side === 'L' ? 1 : -1), -rest.x * (side === 'L' ? 1 : -1), 0)
      frame(rest, restPalm, q1).invert()
      frame(dir, g.palm, q2).multiply(q1)
      hand.slerp(q2, g.palmWeight)
      // Der Unterarm nimmt den größten Teil der Drehung mit, sonst knickt das Handgelenk
      q3.copy(fore).invert().multiply(hand)
      const w = q3.w, along = q3.x * rest.x + q3.y * rest.y + q3.z * rest.z
      const l = Math.hypot(w, along) || 1
      q3.set((rest.x * along) / l, (rest.y * along) / l, (rest.z * along) / l, w / l)
      q4.identity().slerp(q3, 0.55)
      fore.multiply(q4)
    }
    const axis = v4.set(0, 0, side === 'L' ? -1 : 1)
    this.child(`fing${side}`, q1.setFromAxisAngle(axis, (0.15 + g.curl * 1.35)))
    this.child(`tip${side}`, q1.setFromAxisAngle(axis, (0.2 + g.curl * 1.5)))
  }

  /** Überträgt die Weltdrehungen auf die Knochen */
  commit(): void {
    for (let i = 0; i < bones.length; i++) {
      const o = this.boneObjs[i], p = bones[i].parent
      if (p < 0) { o.position.copy(this.wp[i]); o.quaternion.copy(this.wq[i]) }
      else o.quaternion.copy(this.wq[p]).invert().multiply(this.wq[i])
    }
  }
}

export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
