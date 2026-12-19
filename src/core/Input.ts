/**
 * Touch, Maus und Tastatur. Jeder Finger wird einzeln verfolgt, damit Joystick,
 * Kamera und Tasten gleichzeitig funktionieren.
 */
export class Input {
  /** -1 bis 1, y = nach oben geschoben */
  readonly stick = { x: 0, y: 0 }
  enabled = false
  onDrag: (dx: number, dy: number) => void = () => {}
  onZoom: (factor: number) => void = () => {}
  onDoubleTap: () => void = () => {}
  onKey: (key: string) => void = () => {}

  private readonly base: HTMLElement
  private readonly knob: HTMLElement
  private stickId: number | null = null
  private origin = { x: 0, y: 0 }
  private readonly cam = new Map<number, { x: number; y: number }>()
  private tap = { time: 0, x: 0, y: 0, moved: 0 }
  private readonly keys = new Set<string>()
  private readonly RADIUS = 62

  constructor(surface: HTMLElement, base: HTMLElement) {
    this.base = base
    this.knob = base.firstElementChild as HTMLElement

    surface.addEventListener('pointerdown', (e) => this.down(e, surface))
    surface.addEventListener('pointermove', (e) => this.move(e))
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) surface.addEventListener(type, (e) => this.up(e))
    surface.addEventListener('wheel', (e) => { if (this.enabled) this.onZoom(Math.exp(-e.deltaY * 0.0012)) }, { passive: true })

    // Safari: Seite darf weder zoomen noch wandern
    for (const type of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(type, (e) => e.preventDefault())
    document.addEventListener('touchmove', (e) => { if (!(e.target as Element).closest?.('[data-scroll]')) e.preventDefault() }, { passive: false })

    addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey) return
      this.keys.add(e.code)
      this.onKey(e.code)
    })
    addEventListener('keyup', (e) => this.keys.delete(e.code))
    addEventListener('blur', () => this.release())
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.release() })
  }

  release(): void {
    this.stickId = null
    this.cam.clear()
    this.keys.clear()
    this.stick.x = this.stick.y = 0
    this.draw()
  }

  /** Stick plus Tastatur, Länge höchstens 1 */
  read(): { x: number; y: number } {
    if (!this.enabled) return { x: 0, y: 0 }
    const k = (...c: string[]): number => (c.some((x) => this.keys.has(x)) ? 1 : 0)
    const x = this.stick.x + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft')
    const y = this.stick.y + k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown')
    const l = Math.max(1, Math.hypot(x, y))
    return { x: x / l, y: y / l }
  }

  private down(e: PointerEvent, surface: HTMLElement): void {
    if (!this.enabled) return
    // Fehlt nur bei künstlichen Ereignissen, dann läuft die Steuerung trotzdem
    try { surface.setPointerCapture(e.pointerId) } catch { /* kein aktiver Zeiger */ }
    if (this.stickId === null && e.clientX < innerWidth / 3 && e.clientY > innerHeight * 0.28) {
      this.stickId = e.pointerId
      // Der Ring bleibt ganz im Bild, auch wenn der Daumen am Rand aufsetzt
      const m = this.RADIUS + 14
      this.origin = { x: Math.max(m, e.clientX), y: Math.min(innerHeight - m, e.clientY) }
      this.steer(e)
      return
    }
    this.cam.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (this.cam.size === 1) {
      const now = performance.now()
      if (now - this.tap.time < 320 && this.tap.moved < 14 && Math.hypot(e.clientX - this.tap.x, e.clientY - this.tap.y) < 46) {
        this.onDoubleTap()
        this.tap.time = 0
      } else this.tap = { time: now, x: e.clientX, y: e.clientY, moved: 0 }
    } else this.tap.time = 0
  }

  private move(e: PointerEvent): void {
    if (e.pointerId === this.stickId) { this.steer(e); return }
    const p = this.cam.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    if (this.cam.size === 1) {
      this.tap.moved += Math.hypot(dx, dy)
      this.onDrag(dx, dy)
    } else if (this.cam.size === 2) {
      const [a, b] = [...this.cam.values()]
      const before = Math.hypot(a.x - b.x, a.y - b.y)
      const other = p === a ? b : a
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
      if (before > 20 && after > 20) this.onZoom(after / before)
    }
    p.x = e.clientX
    p.y = e.clientY
  }

  private up(e: PointerEvent): void {
    if (e.pointerId === this.stickId) {
      this.stickId = null
      this.stick.x = this.stick.y = 0
      this.draw()
    }
    this.cam.delete(e.pointerId)
  }

  private steer(e: PointerEvent): void {
    const dx = (e.clientX - this.origin.x) / this.RADIUS, dy = (e.clientY - this.origin.y) / this.RADIUS
    const l = Math.hypot(dx, dy)
    const DEAD = 0.14
    const amount = l < DEAD ? 0 : Math.min(1, (l - DEAD) / (1 - DEAD))
    this.stick.x = l ? (dx / l) * amount : 0
    this.stick.y = l ? (-dy / l) * amount : 0
    this.draw(l ? (dx / l) * Math.min(1, l) : 0, l ? (dy / l) * Math.min(1, l) : 0)
  }

  private draw(kx = 0, ky = 0): void {
    const on = this.stickId !== null
    this.base.classList.toggle('active', on)
    this.base.style.transform = on ? `translate3d(${this.origin.x}px, ${this.origin.y}px, 0) translate(-50%, -50%)` : ''
    this.knob.style.transform = `translate3d(${kx * this.RADIUS}px, ${ky * this.RADIUS}px, 0)`
  }
}
