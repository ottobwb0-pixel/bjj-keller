import { Vector3 } from 'three'
import { GROUND_LIMIT, MAT_LIMIT } from '../data/config.ts'
import { actionsFor, poseFor, START_STATE, states } from '../data/graph.ts'
import { poses } from '../data/poses.ts'
import type { ActionDef, GiMode, PairPose, Reaction, StateDef, Vec3 } from '../data/types.ts'
import { separate } from '../figures/contact.ts'
import { damp, ease, Fighter, wrap, type Life } from '../figures/Fighter.ts'
import { Rival } from './Rival.ts'

const DEG = Math.PI / 180
const FREE_MIN = 1.0
const FREE_MAX = 1.65
const TAP_TIME = 1.9

interface Transition {
  from: PairPose; to: PairPose; via: PairPose | null; t: number; duration: number
  circle: boolean; ground: boolean
  /** Bei einer Abwehr kehrt die Bewegung hier um */
  turn?: number
  done: () => void
}

/** Führt beide Figuren durch den Positionsgraphen und über die Matte */
export class Match {
  state: StateDef = states[START_STATE]
  startState = START_STATE
  mode: GiMode
  /** Einstellung im Menü */
  tempo = 1
  /** Bonus durch Explosivität und Müdigkeit des Spielers */
  pace = 1
  readonly rival = new Rival()

  onChange: (state: StateDef, actions: ActionDef[], started: ActionDef | null) => void = () => {}
  onReady: () => void = () => {}
  onStart: (a: ActionDef) => void = () => {}
  onBlocked: (a: ActionDef, r: Reaction, missing: boolean) => void = () => {}
  /** Aktion erfolgreich abgeschlossen */
  onDone: (a: ActionDef, from: StateDef, to: StateDef) => void = () => {}
  onTap: (a: ActionDef) => void = () => {}
  /** Der Gegner hat abgetappt, die Runde kann neu beginnen. */
  onTapEnd: () => void = () => this.reset()

  private readonly player: Fighter
  private readonly opponent: Fighter
  private pose: PairPose
  private move: Transition | null = null
  private queued: ActionDef | null = null
  private theta = 0
  private relYaw = 180
  private time = 0
  private moveStart = -99
  private tapping = 0
  private frozen = false
  private stickHold = 0
  private stickUsed = false
  private readonly lives: [Life, Life] = [
    { time: 0, phase: 0, vx: 0, vz: 0, tug: 0, tap: 0 },
    { time: 0, phase: 4.1, vx: 0, vz: 0, tug: 0, tap: 0 },
  ]
  private readonly last = [new Vector3(), new Vector3()]
  private readonly tmp = new Vector3()
  private readonly want = [new Vector3(), new Vector3()]

  constructor(player: Fighter, opponent: Fighter, mode: GiMode) {
    this.player = player
    this.opponent = opponent
    this.mode = mode
    this.pose = poses[poseFor(this.state, mode)]
  }

  get busy(): boolean { return this.move !== null || this.tapping > 0 }
  get heading(): number { return this.theta }
  get grounded(): boolean { return this.state.movement === 'ground' }
  get actions(): ActionDef[] { return this.rival.visible(actionsFor(this.state, this.mode)) }

  reset(): void { this.jump(this.startState) }

  /** Direkt in einen Teilzustand springen, beide Figuren in der Mattenmitte */
  jump(id: string): void {
    this.state = states[id]
    this.rival.restart()
    this.rival.enter(this.state, actionsFor(this.state, this.mode))
    this.place(poses[poseFor(this.state, this.mode)])
    this.onChange(this.state, this.actions, null)
    this.onReady()
  }

  /** Eine Pose ohne Übergang einnehmen, auch für den Posen-Editor */
  place(pose: PairPose, floor = this.state.movement === 'ground'): void {
    this.pose = pose
    this.still = floor && this.state.movement !== 'ground'
    this.move = null
    this.queued = null
    this.tapping = 0
    this.frozen = false
    this.settled = false
    this.moveStart = -99
    this.theta = -0.6
    const [ox, oz, oyaw] = pose.opponent.root
    this.relYaw = oyaw
    const c = Math.cos(this.theta), s = Math.sin(this.theta)
    const x = ox * c + oz * s, z = -ox * s + oz * c
    this.player.ground.set(-x / 2, 0, -z / 2)
    this.opponent.ground.set(x / 2, 0, z / 2)
    this.player.yaw = this.theta
    this.opponent.yaw = this.theta + oyaw * DEG
    this.last[0].copy(this.player.ground)
    this.last[1].copy(this.opponent.ground)
    for (const f of [this.player, this.opponent]) { f.resetFeet(); f.push.set(0, 0, 0) }
  }

  setMode(mode: GiMode): void {
    if (mode === this.mode) return
    this.mode = mode
    this.player.setMode(mode)
    this.opponent.setMode(mode)
    this.reset()
  }

  /** Figuren halten an, z. B. nach Ablauf der Kampfzeit */
  freeze(on: boolean): void { this.frozen = on; this.queued = null }

  perform(action: ActionDef): void {
    if (this.tapping > 0 || this.frozen) return
    if (this.move) { this.queued = action; return }
    const from = this.state
    const missing = this.rival.missingSetup(action)
    const r = this.rival.decide(action, this.time - this.moveStart, from)
    const next = states[action.to]
    const to = action.tap ? poses[action.tap] : poses[poseFor(next, this.mode)]
    const ground = from.movement === 'ground' || next.movement === 'ground'
    const duration = action.duration / this.pace
    this.onStart(action)
    if (r) { this.block(action, r, missing, to, ground, duration); return }

    this.rival.success(action)
    this.moveStart = this.time
    this.move = {
      from: this.pose, to, via: action.via ? poses[action.via] : null, t: 0, duration, circle: !!action.circle, ground,
      done: () => {
        this.onDone(action, from, action.tap ? from : next)
        if (action.tap) { this.tapping = TAP_TIME; this.onTap(action) } else this.onReady()
      },
    }
    this.pose = to
    if (!action.tap) {
      this.state = next
      this.rival.enter(next, actionsFor(next, this.mode))
    }
    this.onChange(this.state, action.tap ? [] : this.actions, action)
  }

  /** Der Gegner bewegt sich selbst, z. B. zieht er Guard. Er verteidigt dabei nur, er punktet nie. */
  opponentMove(id: string, via?: string): boolean {
    if (this.busy || this.frozen) return false
    const next = states[id], to = poses[poseFor(next, this.mode)]
    this.move = {
      from: this.pose, to, via: via ? poses[via] : null, t: 0, duration: 1.1, circle: false, ground: next.movement === 'ground',
      done: () => this.onReady(),
    }
    this.pose = to
    this.state = next
    this.rival.restart()
    this.rival.enter(next, actionsFor(next, this.mode))
    this.onChange(next, this.actions, null)
    return true
  }

  /** Die Bewegung beginnt, der Gegner wehrt ab, danach seine neue Haltung */
  private block(action: ActionDef, r: Reaction, missing: boolean, to: PairPose, ground: boolean, duration: number): void {
    this.rival.blocked(action)
    const origin = this.state, back = this.pose
    const next = r.to ? states[r.to] : origin
    const settle = poses[poseFor(next, this.mode)]
    this.state = next
    this.rival.enter(next, actionsFor(next, this.mode), r)
    this.onBlocked(action, r, missing)
    this.onChange(next, this.actions, action)
    this.move = {
      from: back, to, via: null, t: 0, duration: Math.max(0.5, duration * 0.8), turn: 0.4, circle: !!action.circle, ground,
      done: () => {
        if (settle === back) { this.onReady(); return }
        this.move = { from: back, to: settle, via: null, t: 0, duration: 0.5, circle: false, ground, done: () => this.onReady() }
      },
    }
    this.pose = settle
    this.moveStart = -99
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
      if (m.turn) s = Math.sin(m.t * Math.PI) * m.turn
      if (m.via) {
        if (s < 0.5) { a = m.from; b = m.via; s *= 2 } else { a = m.via; b = m.to; s = (s - 0.5) * 2 }
      } else { a = m.from; b = m.to }
    } else if (!this.tapping && !this.frozen) this.stickAction(dt, stickX, stickZ)
    if (this.tapping || this.frozen) stickX = stickZ = 0

    this.moveGround(a.opponent.root, b.opponent.root, s, m, dt, stickX, stickZ)
    this.updateLife(dt)
    this.solve(a, b, s, dt)

    if (m && m.t >= 1) {
      this.move = null
      m.done()
      const q = this.queued
      if (!this.move) {
        this.queued = null
        if (q && this.actions.includes(q)) this.perform(q)
      }
    }
    if (this.tapping > 0) {
      this.tapping -= dtReal
      if (this.tapping <= 0) { this.tapping = 0; this.onTapEnd() }
    }
  }

  private solve(a: PairPose, b: PairPose, s: number, dt: number): void {
    const { player: P, opponent: O } = this
    const [lp, lo] = this.lives
    P.solveTrunk(a.player, b.player, s, lp)
    O.solveTrunk(a.opponent, b.opponent, s, lo)
    const [wp, wo] = this.want
    separate(P.body, O.body, wp.set(0, 0, 0), wo.set(0, 0, 0))
    const k = dt > 0 && this.settled ? damp(22, dt) : 1
    P.push.lerp(wp, k); O.push.lerp(wo, k)
    P.applyPush(); O.applyPush()
    // Füße am Bein des Partners brauchen dessen gelöste Beine
    const pFirst = Fighter.feetDepend(b.opponent) || Fighter.feetDepend(a.opponent)
    const order: [Fighter, 'player' | 'opponent', Life, Fighter][] = [[P, 'player', lp, O], [O, 'opponent', lo, P]]
    if (!pFirst) order.reverse()
    for (const [f, who, l, other] of order) f.solveLegs(a[who], b[who], s, l, dt, other)
    // Gegenseitige Griffe: zweimal rechnen, bis beide Seiten zusammenpassen
    for (let i = 0; i < 2; i++) for (const [f, who, l, other] of order) f.solveArms(a[who], b[who], s, other, l, this.settled ? dt / 2 : 0)
    P.commit(); O.commit()
    this.settled = true
  }
  private settled = false
  /** Posen-Editor: Bodenpose ohne passenden Zustand */
  private still = false

  /** Joystick länger zur Seite: Winkel ziehen */
  private stickAction(dt: number, x: number, z: number): void {
    const side = Math.abs(x * Math.cos(this.theta) - z * Math.sin(this.theta))
    if (side < 0.35) { this.stickHold = 0; this.stickUsed = false; return }
    const a = this.state.stick
    if (!a || this.stickUsed || (a.mode && a.mode !== this.mode)) return
    this.stickHold += dt
    if (this.stickHold > 0.35) { this.stickUsed = true; this.stickHold = 0; this.perform(a) }
  }

  private moveGround(ra: Vec3, rb: Vec3, s: number, m: Transition | null, dt: number, sx: number, sz: number): void {
    const P = this.player.ground, O = this.opponent.ground
    const rx = ra[0] + (rb[0] - ra[0]) * s, rz = ra[1] + (rb[1] - ra[1]) * s
    const yaw = ra[2] + (wrap((rb[2] - ra[2]) * DEG) / DEG) * s
    const ground = m ? m.ground : this.still || this.state.movement === 'ground'
    const free = this.state.movement === 'free' && !m && !ground

    if (ground) this.moveOnFloor(rx, rz, yaw, m, dt, sx, sz)
    else {
      const want = Math.hypot(rx, rz), bearing = Math.atan2(rx, rz)
      const speed = (free ? (this.state.id === 'stand.shot' ? 0.8 : 1.35) : m ? 0.25 : 0.75) * this.pace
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
    }
    this.relYaw = yaw

    this.keepOnMat(P, O, free, ground, dt)
    const k = damp(m ? 22 : 10, dt)
    this.player.yaw += wrap(this.theta - this.player.yaw) * k
    this.opponent.yaw += wrap(this.theta + yaw * DEG - this.opponent.yaw) * k
  }

  /** Am Boden liegen beide eng zusammen, deshalb führt hier die Blickrichtung und nicht die Verbindungslinie */
  private moveOnFloor(rx: number, rz: number, yaw: number, m: Transition | null, dt: number, sx: number, sz: number): void {
    const P = this.player.ground, O = this.opponent.ground
    if (m?.circle) this.theta -= wrap((yaw - this.relYaw) * DEG)
    const c0 = Math.cos(this.theta), s0 = Math.sin(this.theta)
    const side = sx * c0 - sz * s0, fwd = sx * s0 + sz * c0
    if (!m) {
      this.theta += side * 0.75 * dt
      const v = fwd * 0.3 * dt
      P.x += s0 * v; P.z += c0 * v; O.x += s0 * v; O.z += c0 * v
    }
    const c = Math.cos(this.theta), s = Math.sin(this.theta)
    const dx = rx * c + rz * s - (O.x - P.x), dz = -rx * s + rz * c - (O.z - P.z)
    const k = damp(m ? 16 : 20, dt), share = m?.circle ? 0 : 0.5
    O.x += dx * k * share; O.z += dz * k * share
    P.x -= dx * k * (1 - share); P.z -= dz * k * (1 - share)
  }

  private keepOnMat(P: Vector3, O: Vector3, free: boolean, ground: boolean, dt: number): void {
    const soft = damp(5, dt)
    for (const axis of ['x', 'z'] as const) {
      if (free) {
        P[axis] = Math.min(MAT_LIMIT, Math.max(-MAT_LIMIT, P[axis]))
        O[axis] = Math.min(MAT_LIMIT, Math.max(-MAT_LIMIT, O[axis]))
        continue
      }
      const out = (limit: number): number => Math.max(0, P[axis] - limit, O[axis] - limit) - Math.max(0, -limit - P[axis], -limit - O[axis])
      // Liegende brauchen mehr Platz und rutschen sanft zur Mitte
      const over = ground ? out(GROUND_LIMIT) * soft : out(MAT_LIMIT)
      P[axis] -= over
      O[axis] -= over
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
      l.tug += ((this.state.movement !== 'free' && !this.move ? 1 : 0) - l.tug) * damp(3, dt)
      l.tap += ((i === 1 && this.tapping > 0 ? 1 : 0) - l.tap) * damp(12, dt)
    })
  }
}
