import { Bone, Color, Group, Matrix4, MeshStandardMaterial, Quaternion, Skeleton, SkinnedMesh, Vector3, type BufferGeometry } from 'three'
import type { AnchorId, FighterPose, FootSpec, GiMode, HandSpec } from '../data/types.ts'
import { buildBody, type BodyGeometry, type Look } from './body.ts'
import { Body, limbCost } from './contact.ts'
import { clothMaterial } from './materials.ts'
import { anchors, ANKLE, B, bones, onLeg } from './skeleton.ts'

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
  /** Abklopfen, 0 bis 1 */
  tap: number
}

interface Foot {
  planted: Vector3
  yaw: number
  from: Vector3
  fromYaw: number
  t: number
  pos: Vector3
  heel: number
  /** Bodenkampf: Fuß folgt der Pose statt zu schreiten */
  loose: boolean
  off: Vector3
  swivel: number
}

interface HandGoal { pos: Vector3; pole: Vector3; palm: Vector3; palmWeight: number; curl: number; swivel: number }

// Wiederverwendete Hilfsobjekte, damit pro Bild kein Speicher anfällt
const v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3(), v4 = new Vector3(), v5 = new Vector3(), v6 = new Vector3()
const q1 = new Quaternion(), q2 = new Quaternion(), q3 = new Quaternion(), q4 = new Quaternion()
const w1 = new Vector3(), w2 = new Vector3(), w3 = new Vector3(), w4 = new Vector3(), w5 = new Vector3()
const m1 = new Matrix4()
const SWIVELS = [0, 0.28, -0.28, 0.6, -0.6, 1, -1]

/** Drehung, deren x-Achse auf dir und deren z-Achse möglichst auf normal zeigt */
function frame(dir: Vector3, normal: Vector3, out: Quaternion): Quaternion {
  v5.copy(normal).addScaledVector(dir, -normal.dot(dir)).normalize()
  v6.crossVectors(v5, dir)
  m1.makeBasis(dir, v6, v5)
  return out.setFromRotationMatrix(m1)
}
const euler = (pitch: number, yaw: number, roll: number, out: Quaternion, twist = 0): Quaternion => {
  out.setFromAxisAngle(UP, yaw * DEG)
  q4.setFromAxisAngle(v6.set(1, 0, 0), pitch * DEG)
  out.multiply(q4)
  q4.setFromAxisAngle(v6.set(0, 0, 1), roll * DEG)
  out.multiply(q4)
  return twist ? out.multiply(q4.setFromAxisAngle(UP, twist * DEG)) : out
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
  /** Kapseln für die Kollision */
  readonly body = new Body()
  /** Verschiebung durch Körperkontakt */
  readonly push = new Vector3()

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
    const foot = (): Foot => ({ planted: new Vector3(), yaw: 0, from: new Vector3(), fromYaw: 0, t: 1, pos: new Vector3(), heel: 0, loose: false, off: new Vector3(), swivel: 0 })
    this.feet = { L: foot(), R: foot() }
    const goal = (): HandGoal => ({ pos: new Vector3(), pole: new Vector3(), palm: new Vector3(), palmWeight: 0, curl: 0, swivel: 0 })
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
    this.setGi(this.giColor)
  }

  setBelt(color: string): void { this.beltMat.color = new Color(color) }

  /** Gi umfärben: Faktor auf die gebackene Stofffarbe, deshalb ohne Neuaufbau. Nur im Gi-Modus. */
  setGi(color: string | null): void {
    this.giColor = color
    const c = this.clothMat.color.set('#ffffff')
    if (!color || !this.meshes[3].visible) return
    const base = new Color(this.look.gi.cloth), want = new Color(color)
    c.setRGB(want.r / base.r, want.g / base.g, want.b / base.b)
  }
  private giColor: string | null = null

  /** Kopf ausblenden, sein Schatten bleibt */
  hideHead(hidden: boolean): void {
    this.headMat.colorWrite = !hidden
    this.headMat.depthWrite = !hidden
  }

  get triangles(): number {
    return this.meshes.reduce((n, m) => n + (m.visible ? (m.geometry.index?.count ?? 0) / 3 : 0), 0)
  }

  /** Wie aufrecht der Rumpf ist: 1 stehend, 0 liegend */
  get upright(): number { return Math.max(0, Math.min(1, (this.wp[0].y - 0.35) / 0.35)) }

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

  solveTrunk(a: FighterPose, b: FighterPose, t: number, life: Life): void {
    const mix = (i: 0 | 1 | 2, k: 'pelvis' | 'spine' | 'neck'): number => a[k][i] + (b[k][i] - a[k][i]) * t
    const s = life.time + life.phase
    const breath = Math.sin(s * 1.9)
    const sway = Math.sin(s * 0.83) * 0.6 + Math.sin(s * 1.37 + 2) * 0.4
    const speed = Math.min(1, Math.hypot(life.vx, life.vz))
    const tug = life.tug * (Math.sin(s * 2.6) * 0.6 + Math.sin(s * 4.3 + 1) * 0.4)
    // Am Boden kleinere Bewegungen, dort trägt die Matte
    const up = Math.max(0.35, Math.min(1, mix(1, 'pelvis') / 0.8)), lean = up > 0.8 ? 1 : 0

    const yawQ = q1.setFromAxisAngle(UP, this.yaw)
    this.wp[0].set(
      mix(0, 'pelvis') + sway * 0.014 * up,
      mix(1, 'pelvis') + breath * 0.003 - speed * 0.02 * lean,
      mix(2, 'pelvis') + (Math.sin(s * 0.71 + 1) * 0.01 + tug * 0.018) * up,
    ).applyQuaternion(yawQ).add(this.ground)

    euler(a.pelvisRot[0], a.pelvisRot[1], a.pelvisRot[2], q2, a.pelvisRot[3])
    if (b !== a) q2.slerp(euler(b.pelvisRot[0], b.pelvisRot[1], b.pelvisRot[2], q3, b.pelvisRot[3]), t)
    this.wq[0].copy(yawQ).multiply(q2).multiply(euler((life.vz * 5 * lean + tug * 2) * up, sway * 2 * up, -life.vx * 4 * lean, q3))

    const sp = [mix(0, 'spine') / 3, mix(1, 'spine') / 3, mix(2, 'spine') / 3]
    this.child('spine1', euler(sp[0], sp[1] - sway * 0.5, sp[2] - sway * 0.4, q2))
    this.child('spine2', euler(sp[0] - breath * 0.4, sp[1], sp[2] - sway * 0.4, q2))
    this.child('spine3', euler(sp[0] - breath * 0.9 - tug * 1.5, sp[1], sp[2], q2))
    this.child('neck', euler(mix(0, 'neck') * 0.5 + breath * 0.5, mix(1, 'neck') * 0.5, mix(2, 'neck') * 0.5, q2))
    this.child('head', euler(mix(0, 'neck') * 0.5 + breath * 0.4, mix(1, 'neck') * 0.5 + sway * 1.5, mix(2, 'neck') * 0.5, q2))
    for (const side of SIDES) this.child(`clav${side}`, q2.identity())
    this.body.update(0, 4, this.wp, this.wq)
  }

  /** Rumpf nach der Kollision verschieben */
  applyPush(): void {
    for (let i = 0; i < bones.length; i++) this.wp[i].add(this.push)
    this.body.update(0, 4, this.wp, this.wq)
  }

  private child(name: string, local: Quaternion): void {
    const i = B[name], p = bones[i].parent
    this.wq[i].copy(this.wq[p]).multiply(local)
    this.wp[i].copy(this.offsets[i]).applyQuaternion(this.wq[p]).add(this.wp[p])
  }

  /** Hängen die Füße an den Beinen des Partners, muss er zuerst gelöst sein */
  static feetDepend(p: FighterPose): boolean {
    return SIDES.some((s) => { const r = p.feet[s].ref; return !!r && r !== 'root' && onLeg(r) })
  }

  solveLegs(a: FighterPose, b: FighterPose, t: number, life: Life, dt: number, other: Fighter): void {
    const speed = Math.hypot(life.vx, life.vz)
    for (const side of SIDES) {
      const fa = a.feet[side], fb = b.feet[side], f = this.feet[side], sign = side === 'L' ? 1 : -1
      const leg = this.legs[side]
      const loose = (fa.free ? 1 - t : 0) + (fb.free ? t : 0)
      const homeYaw = this.yaw + sign * (fa.out + (fb.out - fa.out) * t) * DEG
      const heel = (fa.heel ?? 0) + ((fb.heel ?? 0) - (fa.heel ?? 0)) * t
      this.child(`thigh${side}`, q2.identity())

      if (loose > 0) {
        this.footTarget(fa, other, w1)
        this.footTarget(fb, other, w2)
        const target = w1.lerp(w2, t)
        // Beim Wechsel zwischen Posen hebt der Fuß leicht ab, statt durch Körper zu schneiden
        if (fa !== fb) target.y += Math.sin(t * Math.PI) * 0.06
        if (!this.placed) f.off.set(0, 0, 0)
        else if (!f.loose) f.off.copy(f.pos).sub(target)
        f.off.multiplyScalar(Math.exp(-9 * dt))
        f.pos.copy(target).add(f.off)
        f.pos.y = Math.max(0.045, f.pos.y)
        f.loose = true
        f.planted.copy(f.pos).setY(0); f.yaw = homeYaw; f.t = 1; f.heel = heel
      } else {
        if (f.loose) { f.loose = false; f.planted.copy(f.pos).setY(0) }
        this.step(fa, fb, t, side, homeYaw, heel, speed, life, dt)
      }

      // Knie: im Stand zwischen Fußrichtung und Becken, am Boden frei aus der Hüfte
      this.kneePole(fa, f, side, w3)
      this.kneePole(fb, f, side, w4)
      const pole = w3.lerp(w4, t)
      if (loose > 0) {
        f.swivel += (this.bestSwivel(leg, f.pos, pole, 0.06, other, f.swivel) - f.swivel) * (this.placed ? damp(14, dt) : 1)
      } else f.swivel *= Math.exp(-12 * dt)
      this.solveLimb(leg, f.pos, pole, f.swivel)

      const h = f.heel * DEG
      const planted = q2.setFromAxisAngle(UP, f.yaw).multiply(q3.setFromAxisAngle(v6.set(1, 0, 0), h))
      const flex = (fa.flex ?? 25) + ((fb.flex ?? 25) - (fa.flex ?? 25)) * t
      const free = q3.copy(this.wq[leg.lower]).multiply(q4.setFromAxisAngle(v6.set(1, 0, 0), flex * DEG))
      this.wq[leg.end].copy(planted).slerp(free, loose)
      this.child(`toe${side}`, q3.setFromAxisAngle(v6.set(1, 0, 0), -h * (1 - loose)))
    }
    this.placed = true
    this.body.update(4, 8, this.wp, this.wq)
    this.body.update(12, 14, this.wp, this.wq)
  }

  private footTarget(s: FootSpec, other: Fighter, out: Vector3): void {
    if (s.ref && s.ref !== 'root') { other.anchorPos(s.ref, s.at, out); return }
    out.set(s.at[0], s.at[1] + (s.free ? 0 : ANKLE), s.at[2]).applyAxisAngle(UP, this.yaw).add(this.ground)
  }

  private kneePole(s: FootSpec, f: Foot, side: Side, out: Vector3): void {
    const sign = side === 'L' ? 1 : -1
    if (s.knee) {
      out.set(s.knee[0], s.knee[1], s.knee[2]).applyAxisAngle(UP, this.yaw).add(this.ground).sub(this.wp[this.legs[side].upper])
    } else if (s.free) out.set(0.45 * sign, 0, 1).applyQuaternion(this.wq[0])
    else if (s.pole) out.set(s.pole[0], s.pole[1], s.pole[2]).applyAxisAngle(UP, this.yaw)
    else {
      v3.set(0.15 * sign, 0, 1).applyQuaternion(this.wq[0])
      out.set(0, 0, 1).applyAxisAngle(UP, f.yaw).addScaledVector(v3, 0.8)
    }
    out.normalize()
  }

  /** Schrittlogik im Stand */
  private step(fa: FootSpec, fb: FootSpec, t: number, side: Side, homeYaw: number, heel: number, speed: number, life: Life, dt: number): void {
    const f = this.feet[side], other = this.feet[side === 'L' ? 'R' : 'L']
    const y = fa.at[1] + (fb.at[1] - fa.at[1]) * t
    const home = v1.set(fa.at[0] + (fb.at[0] - fa.at[0]) * t, 0, fa.at[2] + (fb.at[2] - fa.at[2]) * t)
      .applyAxisAngle(UP, this.yaw).add(this.ground)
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
    f.pos.set(0, ANKLE + y + lift * 0.055 + Math.sin(h) * ball, 0)
    v3.set(0, 0, (1 - Math.cos(h)) * ball + Math.sin(h) * 0.05).applyAxisAngle(UP, f.yaw)
    f.pos.add(f.planted).add(v3)
  }

  /** Schwenkwinkel, bei dem Knie oder Ellbogen am wenigsten im Partner steckt */
  private bestSwivel(l: Limb, target: Vector3, pole: Vector3, r: number, other: Fighter, now: number): number {
    if (this.wp[0].distanceToSquared(other.wp[0]) > 1.7) return 0
    let best = 0, low = Infinity
    for (let i = 0; i <= SWIVELS.length; i++) {
      const a = i === SWIVELS.length ? now : SWIVELS[i]
      this.joint(l, target, pole, a)
      const cost = limbCost(this.wp[l.upper], w5, v1, r, other.body, 8) + Math.abs(a) * 0.012 + Math.abs(a - now) * 0.008
      if (cost < low) { low = cost; best = a }
    }
    return best
  }

  /** Mittelgelenk nach w5, Endpunkt nach v1, Normale nach v2 */
  private joint(l: Limb, target: Vector3, pole: Vector3, swivel: number): void {
    const s = this.wp[l.upper]
    const dir = v1.copy(target).sub(s)
    const d = Math.min((l.a + l.b) * 0.997, Math.max(Math.abs(l.a - l.b) + 0.03, dir.length()))
    dir.normalize()
    const n = v2.crossVectors(dir, pole).normalize()
    if (swivel) n.applyAxisAngle(dir, swivel)
    const side = v3.crossVectors(n, dir)
    const cos = (l.a * l.a + d * d - l.b * l.b) / (2 * l.a * d)
    const sin = Math.sqrt(Math.max(0, 1 - cos * cos))
    w5.copy(s).addScaledVector(dir, cos * l.a).addScaledVector(side, sin * l.a)
    v1.multiplyScalar(d).add(s)
  }

  private solveLimb(l: Limb, target: Vector3, pole: Vector3, swivel = 0): void {
    this.joint(l, target, pole, swivel)
    const n = v2, u = v3.copy(w5).sub(this.wp[l.upper]).normalize()
    this.wq[l.upper].copy(frame(u, n, q2)).multiply(l.restUpper)
    this.wp[l.lower].copy(w5)
    u.copy(v1).sub(w5).normalize()
    this.wq[l.lower].copy(frame(u, n, q2)).multiply(l.restLower)
    this.wp[l.end].copy(v1)
  }

  // ---------------------------------------------------------------- Arme

  /** Zielpunkte der Hände. Mehrfach aufrufbar, weil sich beide Figuren gegenseitig greifen. */
  solveArms(a: FighterPose, b: FighterPose, t: number, other: Fighter, life: Life, dt: number): void {
    for (const side of SIDES) {
      const g = this.goals[side]
      this.handGoal(a.hands[side], b.hands[side], t, other, g)
      const s = life.time + life.phase + (side === 'L' ? 0 : 1.7)
      const free = (a.hands[side].ref === 'root' ? 1 - t : 0) + (b.hands[side].ref === 'root' ? t : 0)
      g.pos.y += Math.sin(s * 1.5) * 0.013 * free
      g.pos.x += Math.sin(s * 1.1) * 0.01 * free
      // Auf halbem Weg einen kleinen Bogen, damit die Hand nicht durch den Körper schneidet
      if (a.hands[side] !== b.hands[side]) g.pos.y += Math.sin(t * Math.PI) * 0.035

      // Abklopfen: freie Hand schlägt neben dem Körper auf die Matte
      if (life.tap > 0.01 && side === 'L') {
        const beat = Math.abs(Math.sin(life.time * 11))
        w3.copy(this.wp[B.upperL]).addScaledVector(v1.set(1, 0, 0.35).applyQuaternion(this.wq[B.spine3]).setY(0).normalize(), 0.36)
        w3.y = 0.03 + beat * 0.16
        g.pos.lerp(w3, life.tap)
        g.palm.lerp(v1.set(0, -1, 0), life.tap); g.palmWeight = Math.max(g.palmWeight, life.tap); g.curl *= 1 - life.tap
      }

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
      const target = w1.copy(wrist), pole = w2.copy(g.pole).applyQuaternion(this.wq[B.spine3]).normalize()
      target.y = Math.max(0.035, target.y)
      g.swivel += (this.bestSwivel(arm, target, pole, 0.045, other, g.swivel) - g.swivel) * (dt > 0 ? damp(14, dt) : 1)
      this.solveLimb(arm, target, pole, g.swivel)
      this.solveHand(side, arm, g)
    }
    this.body.update(8, 12, this.wp, this.wq)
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
      const own = h.ref.startsWith('own.')
      const id = (own ? h.ref.slice(4) : h.ref) as AnchorId
      const who = own ? this : other
      who.anchorPos(id, h.at, pos)
      q.copy(who.wq[anchors[id].bone])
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
