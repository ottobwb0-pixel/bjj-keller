import { Vector3 } from 'three'
import { MAT_LIMIT } from '../data/config.ts'
import { actionsFor, poseFor, START_STATE, states } from '../data/graph.ts'
import { poses } from '../data/poses.ts'
import type { ActionDef, GiMode, PairPose, StateDef, Vec3 } from '../data/types.ts'
import { damp, ease, wrap, type Fighter, type Life } from '../figures/Fighter.ts'

const DEG = Math.PI / 180
const FREE_MIN = 1.0
const FREE_MAX = 1.65

interface Transition { from: PairPose; to: PairPose; via: PairPose | null; t: number; duration: number; circle: boolean }

/** Führt beide Figuren durch den Positionsgraphen und über die Matte */
export class Match {
  state: StateDef = states[START_STATE]
  mode: GiMode
  tempo = 1
  onChange: (state: StateDef, actions: ActionDef[], started: ActionDef | null) => void = () => {}
  onReady: () => void = () => {}
  onLocked: (action: ActionDef) => void = () => {}

  private readonly player: Fighter
  private readonly opponent: Fighter
  private pose: PairPose
  private move: Transition | null = null
  private queued: ActionDef | null = null
  private theta = 0
  private relYaw = 180
  private time = 0
  private readonly lives: [Life, Life] = [
    { time: 0, phase: 0, vx: 0, vz: 0, tug: 0 },
    { time: 0, phase: 4.1, vx: 0, vz: 0, tug: 0 },
  ]
  private readonly last = [new Vector3(), new Vector3()]
  private readonly tmp = new Vector3()

  constructor(player: Fighter, opponent: Fighter, mode: GiMode) {
    this.player = player
    this.opponent = opponent
    this.mode = mode
    this.pose = poses[poseFor(this.state, mode)]
  }

  get busy(): boolean { return this.move !== null }
  get heading(): number { return this.theta }

  reset(): void { this.jump(START_STATE) }

  /** Direkt in einen Teilzustand springen, beide Figuren in der Mattenmitte */
  jump(id: string): void {
    this.state = states[id]
    this.pose = poses[poseFor(this.state, this.mode)]
    this.move = null
    this.queued = null
    this.theta = -0.6
    const [ox, oz, oyaw] = this.pose.opponent.root
    this.relYaw = oyaw
    const d = Math.hypot(ox, oz) / 2
    this.player.ground.set(-Math.sin(this.theta) * d, 0, -Math.cos(this.theta) * d)
    this.opponent.ground.set(Math.sin(this.theta) * d, 0, Math.cos(this.theta) * d)
    this.player.yaw = this.theta
    this.opponent.yaw = this.theta + oyaw * DEG
    this.last[0].copy(this.player.ground)
    this.last[1].copy(this.opponent.ground)
    this.player.resetFeet()
    this.opponent.resetFeet()
    this.onChange(this.state, actionsFor(this.state, this.mode), null)
    this.onReady()
  }

  setMode(mode: GiMode): void {
    if (mode === this.mode) return
    this.mode = mode
    this.player.setMode(mode)
    this.opponent.setMode(mode)
    this.reset()
  }

  perform(action: ActionDef): void {
    if (action.phase) { this.onLocked(action); return }
    if (this.move) { this.queued = action; return }
    const next = states[action.to]
    const to = poses[poseFor(next, this.mode)]
    this.move = { from: this.pose, to, via: action.via ? poses[action.via] : null, t: 0, duration: action.duration, circle: !!action.circle }
    this.pose = to
    this.state = next
    this.onChange(next, actionsFor(next, this.mode), action)
  }

  /** stick: Wunschrichtung in Weltkoordinaten, Länge 0 bis 1 */
  update(dtReal: number, stickX: number, stickZ: number): void {
    const dt = dtReal * this.tempo
    this.time += dt

    let a = this.pose, b = this.pose, s = 1
    const m = this.move
    if (m) {
      m.t = Math.min(1, m.t + dt / m.duration)
      s = ease(m.t)
      if (m.via) {
        if (s < 0.5) { a = m.from; b = m.via; s *= 2 } else { a = m.via; b = m.to; s = (s - 0.5) * 2 }
      } else { a = m.from; b = m.to }
    }

    this.moveGround(a.opponent.root, b.opponent.root, s, m, dt, stickX, stickZ)
    this.updateLife(dt)

    const [lp, lo] = this.lives
    this.player.solveBody(a.player, b.player, s, lp, dt)
    this.opponent.solveBody(a.opponent, b.opponent, s, lo, dt)
    // Gegenseitige Griffe: zweimal rechnen, bis beide Seiten zusammenpassen
    this.player.solveArms(a.player, b.player, s, this.opponent, lp)
    this.opponent.solveArms(a.opponent, b.opponent, s, this.player, lo)
    this.player.solveArms(a.player, b.player, s, this.opponent, lp)
    this.opponent.solveArms(a.opponent, b.opponent, s, this.player, lo)
    this.player.commit()
    this.opponent.commit()

    if (m && m.t >= 1) {
      this.move = null
      this.onReady()
      const q = this.queued
      this.queued = null
      if (q && actionsFor(this.state, this.mode).includes(q)) this.perform(q)
    }
  }

  private moveGround(ra: Vec3, rb: Vec3, s: number, m: Transition | null, dt: number, sx: number, sz: number): void {
    const P = this.player.ground, O = this.opponent.ground
    const rx = ra[0] + (rb[0] - ra[0]) * s, rz = ra[1] + (rb[1] - ra[1]) * s
    const want = Math.hypot(rx, rz), bearing = Math.atan2(rx, rz)
    const yaw = ra[2] + (wrap((rb[2] - ra[2]) * DEG) / DEG) * s
    const free = this.state.movement === 'free' && !m

    const speed = free ? (this.state.id === 'stand.shot' ? 0.8 : 1.35) : m ? 0.25 : 0.75
    P.x += sx * speed * dt
    P.z += sz * speed * dt

    if (m?.circle) {
      // Der Gegner bleibt stehen, der Spieler läuft um ihn herum
      this.theta -= wrap((yaw - this.relYaw) * DEG)
      const dir = this.theta + bearing
      const d = P.distanceTo(O) + (want - P.distanceTo(O)) * damp(14, dt)
      P.set(O.x - Math.sin(dir) * d, 0, O.z - Math.cos(dir) * d)
    } else {
      const d = P.distanceTo(O) || 0.01
      this.theta = Math.atan2(O.x - P.x, O.z - P.z) - bearing
      const dir = this.theta + bearing
      let shift: number
      if (free) {
        // Er hält Abstand, rennt aber nicht weg und kommt nicht näher als nötig
        const goal = Math.min(FREE_MAX, Math.max(FREE_MIN, d))
        shift = Math.sign(goal - d) * Math.min(Math.abs(goal - d), 1.25 * dt)
        O.x += Math.sin(dir) * shift; O.z += Math.cos(dir) * shift
        const left = 0.72 - P.distanceTo(O)
        if (left > 0) { P.x -= Math.sin(dir) * left; P.z -= Math.cos(dir) * left }
      } else {
        shift = (want - d) * damp(m ? 9 : 16, dt)
        const share = m ? 0.5 : 1
        O.x += Math.sin(dir) * shift * share; O.z += Math.cos(dir) * shift * share
        P.x -= Math.sin(dir) * shift * (1 - share); P.z -= Math.cos(dir) * shift * (1 - share)
      }
    }
    this.relYaw = yaw

    this.keepOnMat(P, O, free)
    const k = damp(m ? 22 : 10, dt)
    this.player.yaw += wrap(this.theta - this.player.yaw) * k
    this.opponent.yaw += wrap(this.theta + yaw * DEG - this.opponent.yaw) * k
  }

  private keepOnMat(P: Vector3, O: Vector3, free: boolean): void {
    for (const axis of ['x', 'z'] as const) {
      if (free) {
        P[axis] = Math.min(MAT_LIMIT, Math.max(-MAT_LIMIT, P[axis]))
        O[axis] = Math.min(MAT_LIMIT, Math.max(-MAT_LIMIT, O[axis]))
      } else {
        const over = Math.max(0, P[axis] - MAT_LIMIT, O[axis] - MAT_LIMIT) - Math.max(0, -MAT_LIMIT - P[axis], -MAT_LIMIT - O[axis])
        P[axis] -= over
        O[axis] -= over
      }
    }
  }

  private updateLife(dt: number): void {
    ;[this.player, this.opponent].forEach((f, i) => {
      const l = this.lives[i], v = this.tmp
      if (dt > 0) v.copy(f.ground).sub(this.last[i]).divideScalar(dt)
      else v.set(0, 0, 0)
      this.last[i].copy(f.ground)
      const c = Math.cos(f.yaw), s = Math.sin(f.yaw)
      const k = damp(9, dt)
      const cap = (n: number): number => Math.min(1.4, Math.max(-1.4, n))
      l.vx += (cap(v.x * c - v.z * s) - l.vx) * k
      l.vz += (cap(v.x * s + v.z * c) - l.vz) * k
      l.time = this.time
      l.tug += ((this.state.movement === 'coupled' && !this.move ? 1 : 0) - l.tug) * damp(3, dt)
    })
  }
}
