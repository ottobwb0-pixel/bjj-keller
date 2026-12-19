import { PerspectiveCamera, Vector3 } from 'three'
import { ROOM_HALF, ROOM_HEIGHT } from '../data/config.ts'
import { damp, wrap, type Fighter } from '../figures/Fighter.ts'

export type View = 'third' | 'first'

const HOME_RADIUS = 3.05
const HOME_PITCH = 0.2
/** Bevorzugter Winkel neben der Kampflinie: Beide Figuren und die Griffe sind zu sehen */
const SIDE = 1.12
const WALL = 0.3

export class CameraRig {
  readonly camera = new PerspectiveCamera(45, 1, 0.05, 30)
  view: View = 'third'
  /** Langsame Fahrt hinter dem Menü */
  showcase = true

  private yaw = 0.4
  private pitch = HOME_PITCH
  private radius = HOME_RADIUS
  private readonly focus = new Vector3(0, 0.95, 0)
  private readonly look = new Vector3()
  private readonly eye = new Vector3()
  private lookYaw = 0
  private lookPitch = 0
  private lastDrag = -99
  private time = 0
  private fresh = true
  private size = [1, 1]
  private readonly v = new Vector3()

  setView(view: View): void {
    this.view = view
    this.lookYaw = this.lookPitch = 0
    this.fresh = true
  }

  resize(w: number, h: number): void {
    this.camera.aspect = w / h
    this.size = [w, h]
  }

  drag(dx: number, dy: number): void {
    this.lastDrag = this.time
    if (this.view === 'third') {
      this.yaw -= dx * 0.0058
      this.pitch = Math.min(1.25, Math.max(-0.12, this.pitch + dy * 0.0045))
    } else {
      this.lookYaw = Math.min(1.3, Math.max(-1.3, this.lookYaw - dx * 0.004))
      this.lookPitch = Math.min(0.8, Math.max(-0.9, this.lookPitch - dy * 0.0035))
    }
  }

  zoom(factor: number): void {
    if (this.view !== 'third') return
    this.lastDrag = this.time
    this.radius = Math.min(4.3, Math.max(1.35, this.radius / factor))
  }

  recenter(): void {
    this.lastDrag = -99
    this.lookYaw = this.lookPitch = 0
    this.radius = HOME_RADIUS
    this.pitch = HOME_PITCH
  }

  /** Blickrichtung in der Ebene, damit der Joystick relativ zur Kamera wirkt */
  get heading(): number {
    this.camera.getWorldDirection(this.v)
    return Math.atan2(this.v.x, this.v.z)
  }

  update(dt: number, player: Fighter, opponent: Fighter, pairHeading: number): void {
    this.time += dt
    if (this.view === 'third' || this.showcase) this.third(dt, player, opponent, pairHeading)
    else this.first(dt, player, opponent)
    // Bild etwas nach links rücken, damit die Tasten rechts unten keinen Kämpfer verdecken
    const [w, h] = this.size
    if (this.view === 'third' && !this.showcase) this.camera.setViewOffset(w, h, w * 0.045, h * 0.02, w, h)
    else this.camera.clearViewOffset()
    this.fresh = false
  }

  private third(dt: number, player: Fighter, opponent: Fighter, heading: number): void {
    const cam = this.camera
    cam.fov = cam.aspect < 1.5 ? 47 : 43
    const a = player.bonePos('spine2'), b = opponent.bonePos('spine2')
    const goal = this.v.addVectors(a, b).multiplyScalar(0.5)
    goal.y = goal.y * 0.8 + 0.02
    this.focus.lerp(goal, this.fresh ? 1 : damp(5, dt))

    if (this.showcase) this.yaw += dt * 0.07
    else if (this.time - this.lastDrag > 3.5) {
      // Kamera steht hinter/neben dem Spieler; die nähere Seite gewinnt
      const back = heading + Math.PI
      const d1 = wrap(back + SIDE - this.yaw), d2 = wrap(back - SIDE - this.yaw)
      const d = Math.abs(d1) < Math.abs(d2) ? d1 : d2
      // Kleine Abweichungen bleiben stehen, sonst wirkt das Bild unruhig
      const over = Math.abs(d) - 0.3
      if (over > 0) this.yaw += Math.sign(d) * over * damp(1.7, dt)
    }

    const cp = Math.cos(this.pitch)
    const dir = this.v.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp)
    // Nicht durch Wände, Boden oder Decke
    let r = this.radius
    const lim = ROOM_HALF - WALL
    for (const k of ['x', 'z'] as const) {
      if (Math.abs(dir[k]) > 1e-4) r = Math.min(r, (Math.sign(dir[k]) * lim - this.focus[k]) / dir[k])
    }
    if (dir.y > 1e-4) r = Math.min(r, (ROOM_HEIGHT - 0.4 - this.focus.y) / dir.y)
    if (dir.y < -1e-4) r = Math.min(r, (0.18 - this.focus.y) / dir.y)
    const want = this.eye.copy(this.focus).addScaledVector(dir, Math.max(0.8, r))
    cam.position.lerp(want, this.fresh ? 1 : damp(13, dt))
    this.look.lerp(this.focus, this.fresh ? 1 : damp(13, dt))
    cam.up.set(0, 1, 0)
    cam.lookAt(this.look)
  }

  private first(dt: number, player: Fighter, opponent: Fighter): void {
    const cam = this.camera
    // 85 Grad quer, daraus der senkrechte Winkel
    cam.fov = (2 * Math.atan(Math.tan((85 * Math.PI) / 360) / Math.max(1, cam.aspect)) * 180) / Math.PI
    const k = this.fresh ? 1 : damp(12, dt)
    // Position folgt dem Kopf, Nicken und Rollen des Kopfes aber nicht: Horizont bleibt ruhig
    const head = player.bonePos('head')
    this.v.set(0, 0.085, 0.1).applyAxisAngle(cam.up.set(0, 1, 0), player.yaw).add(head)
    cam.position.lerp(this.v, k)
    const aim = this.v.copy(opponent.bonePos('spine3')).lerp(opponent.bonePos('neck'), 0.3)
    this.look.lerp(aim, this.fresh ? 1 : damp(6, dt))
    const dir = this.v.copy(this.look).sub(cam.position)
    const flat = Math.hypot(dir.x, dir.z)
    // Steht der Gegner direkt davor, nicht senkrecht nach unten kippen
    const pitch = Math.min(0.75, Math.max(-0.85, Math.atan2(dir.y, Math.max(0.35, flat)) - 0.09 + this.lookPitch))
    const yaw = (flat > 0.12 ? Math.atan2(dir.x, dir.z) : player.yaw) + this.lookYaw
    if (this.time - this.lastDrag > 2.5) {
      this.lookYaw *= 1 - damp(1.5, dt)
      this.lookPitch *= 1 - damp(1.5, dt)
    }
    cam.lookAt(this.eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).add(cam.position))
  }
}
