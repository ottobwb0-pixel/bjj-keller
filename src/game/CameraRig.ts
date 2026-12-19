import { PerspectiveCamera, Vector3 } from 'three'
import { ROOM_HALF, ROOM_HEIGHT } from '../data/config.ts'
import { clearance } from '../figures/contact.ts'
import { damp, wrap, type Fighter } from '../figures/Fighter.ts'

export type View = 'third' | 'first'

const HOME_RADIUS = 3.05
const HOME_PITCH = 0.2
const FLOOR_RADIUS = 2.45
const FLOOR_PITCH = 0.52
/** Bevorzugter Winkel neben der Kampflinie: Beide Figuren und die Griffe sind zu sehen */
const SIDE = 1.12
const WALL = 0.3
/** So viel Platz braucht das Auge in der 1st Person am Boden */
const EYE_SPACE = 0.2

const UP = new Vector3(0, 1, 0)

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
  /** Am Boden schaut die Kamera steiler und näher, solange der Spieler sie nicht selbst einstellt */
  private ground = 0
  private ownPitch = false
  private ownRadius = false
  private readonly shift = new Vector3()
  private readonly crown = new Vector3()
  private readonly back = new Vector3()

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
      if (Math.abs(dy) > 1) this.ownPitch = true
      this.pitch = Math.min(1.25, Math.max(-0.12, this.pitch + dy * 0.0045))
    } else {
      this.lookYaw = Math.min(1.3, Math.max(-1.3, this.lookYaw - dx * 0.004))
      this.lookPitch = Math.min(0.8, Math.max(-0.9, this.lookPitch - dy * 0.0035))
    }
  }

  zoom(factor: number): void {
    if (this.view !== 'third') return
    this.lastDrag = this.time
    this.ownRadius = true
    this.radius = Math.min(4.3, Math.max(1.35, this.radius / factor))
  }

  recenter(): void {
    this.lastDrag = -99
    this.lookYaw = this.lookPitch = 0
    this.ownPitch = this.ownRadius = false
    this.radius = HOME_RADIUS + (FLOOR_RADIUS - HOME_RADIUS) * this.ground
    this.pitch = HOME_PITCH + (FLOOR_PITCH - HOME_PITCH) * this.ground
  }

  /** Feste Einstellung für Bildschirmfotos */
  pose(yaw: number, pitch: number, radius: number): void {
    this.yaw = yaw; this.pitch = pitch; this.radius = radius
    this.lastDrag = 1e9; this.fresh = true; this.ownPitch = this.ownRadius = true
  }

  /** Blickrichtung in der Ebene, damit der Joystick relativ zur Kamera wirkt */
  get heading(): number {
    this.camera.getWorldDirection(this.v)
    return Math.atan2(this.v.x, this.v.z)
  }

  update(dt: number, player: Fighter, opponent: Fighter, pairHeading: number, grounded = false): void {
    this.time += dt
    this.ground += ((grounded ? 1 : 0) - this.ground) * (this.fresh ? 1 : damp(2.2, dt))
    if (this.view === 'third' || this.showcase) this.third(dt, player, opponent, pairHeading)
    else this.first(dt, player, opponent)
    // Bild etwas nach links rücken, damit die Tasten rechts unten keinen Kämpfer verdecken
    const [w, h] = this.size
    if (this.view === 'third' && !this.showcase) this.camera.setViewOffset(w, h, w * 0.045, h * (0.02 - 0.065 * this.ground), w, h)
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

    const g = this.ground, ease = damp(3, dt)
    if (!this.ownPitch) this.pitch += (HOME_PITCH + (FLOOR_PITCH - HOME_PITCH) * g - this.pitch) * ease
    if (!this.ownRadius) this.radius += (HOME_RADIUS + (FLOOR_RADIUS - HOME_RADIUS) * g - this.radius) * ease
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

  /** Das Auge ist so weit vom Kopf weg, dass der eigene Kopf sichtbar sein muss */
  get outside(): boolean { return this.view === 'first' && this.shift.length() > 0.24 }

  /** Im engen Bodenkampf rückt das Auge so weit weg, dass es nicht im Stoff steckt */
  private makeRoom(eye: Vector3, aim: Vector3, player: Fighter, opponent: Fighter, dt: number): void {
    const crown = this.crown.set(0, 1, 0).applyQuaternion(player.boneQuat('head')).setY(Math.max(0, this.crown.y) + 0.45).normalize()
    const away = eye.clone().sub(aim).setY(0.35).normalize()
    const free = (d: Vector3, s: number): number => {
      const x = eye.x + d.x * s, y = Math.max(0.16, eye.y + d.y * s), z = eye.z + d.z * s
      return Math.min(clearance(opponent.body, x, y, z) - EYE_SPACE, s > 0.2 ? clearance(player.body, x, y, z) - 0.06 : 9)
    }
    // Auf dem Rücken weicht der Kopf nach hinten aus, von oben hebt er sich und schaut runter
    const supine = new Vector3(0, 0, 1).applyQuaternion(player.boneQuat('spine3')).y > 0.1
    const behind = new Vector3(-Math.sin(player.yaw) * 0.55, 1, -Math.cos(player.yaw) * 0.55).normalize()
    const want = this.eye.set(0, 0, 0)
    if (this.ground > 0.5) {
      search: for (let s = 0; s <= 0.72; s += 0.08) for (const d of supine ? [crown, away] : [behind, UP]) if (free(d, s) >= 0 || s > 0.7) { want.copy(d).multiplyScalar(s); break search }
    }
    if (this.ground > 0.5 && !supine) {
      // Liegt seine Brust unter oder hinter den Augen (Mount), zählt sein Kopf als Ziel und das Auge rückt zurück
      const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw)
      // Seitwärts versetzt (Side Control) bleibt der Blick auf seiner Brust
      const ahead = (aim.x - eye.x - want.x) * fx + (aim.z - eye.z - want.z) * fz
      if (ahead < 0.15) {
        aim.copy(opponent.bonePos('head'))
        const gap = 0.1 - ((aim.x - eye.x - want.x) * fx + (aim.z - eye.z - want.z) * fz)
        if (gap > 0) { want.x -= fx * Math.min(0.16, gap); want.z -= fz * Math.min(0.16, gap) }
        // Schulterblick: etwas zur Seite, damit der eigene Kopf ihn nicht verdeckt
        want.x -= fz * 0.26; want.z += fx * 0.26
        want.y = Math.max(want.y, 0.36)
      }
    }
    this.shift.lerp(want, this.fresh ? 1 : damp(4, dt))
    if (eye.y + this.shift.y < 0.16) this.shift.y = 0.16 - eye.y
  }

  private first(dt: number, player: Fighter, opponent: Fighter): void {
    const cam = this.camera
    // 85 Grad quer, daraus der senkrechte Winkel
    cam.fov = (2 * Math.atan(Math.tan((85 * Math.PI) / 360) / Math.max(1, cam.aspect)) * 180) / Math.PI
    const k = this.fresh ? 1 : damp(12, dt)
    // Position folgt dem Kopf, Nicken und Rollen des Kopfes aber nicht: Horizont bleibt ruhig
    const head = player.bonePos('head')
    // Im Liegen sitzen die Augen nicht mehr über dem Hals, deshalb wandert der Versatz mit dem Kopf
    this.v.set(0, 0.085, 0.1).applyAxisAngle(cam.up.set(0, 1, 0), player.yaw)
    this.eye.set(0, 0.085, 0.1).applyQuaternion(player.boneQuat('head'))
    this.v.lerp(this.eye, this.ground).add(head)
    const base = this.back.copy(this.v)
    this.v.add(this.shift)
    cam.position.lerp(this.v, k)
    const aim = this.v.copy(opponent.bonePos('spine3')).lerp(opponent.bonePos('neck'), 0.3)
    if (this.ground > 0.5) {
      // Sitzt der Gegner im Rücken, geht der Blick nach vorn statt in sein Gesicht
      const chest = this.crown.set(0, 0, 1).applyQuaternion(player.boneQuat('spine3'))
      const to = aim.clone().sub(base).normalize()
      if (to.dot(chest) < -0.05) aim.copy(base).addScaledVector(chest, 1).setY(Math.max(0.1, base.y + chest.y - 0.35))
    }
    this.makeRoom(base, aim, player, opponent, dt)
    this.look.lerp(aim, this.fresh ? 1 : damp(6, dt))
    const dir = this.v.copy(this.look).sub(cam.position)
    const flat = Math.hypot(dir.x, dir.z)
    // Steht der Gegner direkt davor, nicht senkrecht nach unten kippen
    const pitch = Math.min(0.75 + 0.4 * this.ground, Math.max(-0.85 - 0.5 * this.ground, Math.atan2(dir.y, Math.max(0.35 - 0.2 * this.ground, flat)) - 0.09 + this.lookPitch))
    const yaw = (flat > 0.12 ? Math.atan2(dir.x, dir.z) : player.yaw) + this.lookYaw
    if (this.time - this.lastDrag > 2.5) {
      this.lookYaw *= 1 - damp(1.5, dt)
      this.lookPitch *= 1 - damp(1.5, dt)
    }
    cam.lookAt(this.eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).add(cam.position))
  }
}
