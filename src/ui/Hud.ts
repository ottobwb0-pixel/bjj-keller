import type { ActionDef, StateDef } from '../data/types.ts'
import { icon } from './icons.ts'

const LONG_PRESS = 430
const categoryName = { grip: 'Griff und Kontrolle', move: 'Bewegung und Position', defense: 'Verteidigung und Escape', submission: 'Submission' } as const

interface Slot { el: HTMLButtonElement; icon: HTMLElement; label: HTMLElement; hint: HTMLElement; action: ActionDef | null }

const $ = <T extends HTMLElement>(sel: string): T => document.querySelector<T>(sel)!

export class Hud {
  onAction: (a: ActionDef) => void = () => {}
  showHint = true

  private readonly root = $('#hud')
  private readonly where = $('#where')
  private readonly toast = $('#toast')
  private readonly info = $('#info')
  private readonly slots: Slot[]
  private toastTimer = 0
  private swapTimer = 0

  constructor() {
    this.slots = [...document.querySelectorAll<HTMLButtonElement>('#actions .act')].map((el) => {
      el.innerHTML = '<span class="ic"></span><span class="lb"></span><span class="hi"></span>'
      const [ic, lb, hi] = [...el.children] as HTMLElement[]
      const slot: Slot = { el, icon: ic, label: lb, hint: hi, action: null }
      this.bind(slot)
      return slot
    })
  }

  private bind(slot: Slot): void {
    const { el } = slot
    let timer = 0, held = false, pointer = -1
    const stop = (): void => {
      clearTimeout(timer)
      pointer = -1
      el.classList.remove('press')
      this.info.classList.remove('show')
    }
    el.addEventListener('pointerdown', (e) => {
      if (pointer !== -1 || !slot.action) return
      pointer = e.pointerId
      held = false
      try { el.setPointerCapture(e.pointerId) } catch { /* kein aktiver Zeiger */ }
      el.classList.add('press')
      timer = window.setTimeout(() => { held = true; if (slot.action) this.showInfo(slot.action) }, LONG_PRESS)
    })
    el.addEventListener('pointerup', (e) => {
      if (e.pointerId !== pointer) return
      const r = el.getBoundingClientRect()
      // Etwas Toleranz, weil der Daumen beim Loslassen rutscht
      const inside = e.clientX > r.left - 18 && e.clientX < r.right + 18 && e.clientY > r.top - 18 && e.clientY < r.bottom + 18
      const fire = inside && !held
      stop()
      if (fire) this.trigger(slot)
    })
    el.addEventListener('pointercancel', stop)
    el.addEventListener('lostpointercapture', () => { if (pointer !== -1) stop() })
  }

  /** Auch für Tastatur: Platz 0 bis 3 */
  press(i: number): void { if (this.slots[i]) this.trigger(this.slots[i]) }

  private trigger(slot: Slot): void {
    if (!slot.action) return
    slot.el.classList.remove('fire')
    void slot.el.offsetWidth
    slot.el.classList.add('fire')
    this.onAction(slot.action)
  }

  private showInfo(a: ActionDef): void {
    this.info.innerHTML = ''
    const h = document.createElement('h3'), k = document.createElement('span'), p = document.createElement('p')
    h.textContent = a.label
    k.textContent = a.phase ? `${categoryName[a.category]} · kommt in Phase ${a.phase}` : categoryName[a.category]
    k.dataset.cat = a.category
    p.textContent = a.info
    this.info.append(h, k, p)
    this.info.classList.add('show')
  }

  setState(state: StateDef, actions: ActionDef[], instant: boolean): void {
    this.where.innerHTML = ''
    const b = document.createElement('b')
    b.textContent = state.position
    this.where.append(b, ` ${state.name}`)

    clearTimeout(this.swapTimer)
    const fill = (): void => {
      this.slots.forEach((s, i) => {
        const a = actions[i] ?? null
        s.action = a
        s.el.classList.toggle('empty', !a)
        s.el.classList.toggle('locked', !!a?.phase)
        s.el.classList.remove('out', 'fire')
        if (!a) return
        s.el.dataset.cat = a.category
        s.icon.innerHTML = icon(a.icon)
        s.label.textContent = a.label
        s.hint.textContent = a.hint
        s.el.setAttribute('aria-label', `${a.label}: ${a.hint}`)
      })
      this.root.querySelector('#actions')!.classList.remove('swap')
      void this.root.offsetWidth
      this.root.querySelector('#actions')!.classList.add('swap')
    }
    if (instant) { fill(); return }
    // Alte Tasten sind sofort tot, damit kein Doppeltipp eine fremde Aktion auslöst
    for (const s of this.slots) { s.action = null; s.el.classList.add('out') }
    this.swapTimer = window.setTimeout(fill, 130)
  }

  setBusy(busy: boolean): void { this.root.classList.toggle('busy', busy) }

  say(text: string): void {
    this.toast.textContent = text
    this.toast.classList.add('show')
    clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('show'), 1700)
  }

  show(on: boolean): void { this.root.classList.toggle('hidden', !on) }
}
