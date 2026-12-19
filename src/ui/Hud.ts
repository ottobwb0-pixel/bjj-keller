import type { ActionDef, StateDef } from '../data/types.ts'
import type { Result } from '../game/Session.ts'
import { h } from './dom.ts'
import { icon } from './icons.ts'

const LONG_PRESS = 430
const categoryName = { grip: 'Griff und Kontrolle', move: 'Bewegung und Position', defense: 'Verteidigung und Escape', submission: 'Submission' } as const

interface Slot { el: HTMLButtonElement; icon: HTMLElement; label: HTMLElement; hint: HTMLElement; action: ActionDef | null }
export interface Score { points: number; goal: number; time: number; energy: number; rival: number | null }

const $ = <T extends HTMLElement>(sel: string): T => document.querySelector<T>(sel)!

export class Hud {
  onAction: (a: ActionDef) => void = () => {}
  onResultButton: (i: number) => void = () => {}

  private readonly root = $('#hud')
  private readonly where = $('#where')
  private readonly toast = $('#toast')
  private readonly info = $('#info')
  private readonly name = $('#banner')
  private readonly chain = $('#steps')
  private readonly board = $('#score')
  private readonly result = $('#result')
  private readonly actions = $('#actions')
  private readonly slots: Slot[]
  private readonly stickHint = $('#stickhint')
  private readonly veil = $('#fade')
  private toastTimer = 0
  private swapTimer = 0
  private bannerTimer = 0
  private last: Record<string, string> = {}
  private marked: { warn: ReadonlySet<string>; open: ReadonlySet<string>; next: string | null } = { warn: new Set(), open: new Set(), next: null }

  constructor() {
    this.slots = [...document.querySelectorAll<HTMLButtonElement>('#actions .act')].map((el) => {
      el.innerHTML = '<span class="ic"></span><span class="lb"></span><span class="hi"></span>'
      const [ic, lb, hi] = [...el.children] as HTMLElement[]
      const slot: Slot = { el, icon: ic, label: lb, hint: hi, action: null }
      this.bind(slot)
      return slot
    })
    this.board.innerHTML = '<p class="mine"><b></b><span>Du</span></p><p class="clock"></p><p class="aim"><b></b><span>Ziel</span></p><i class="bar me"><i></i></i><i class="bar him"><i></i></i>'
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
    if (!slot.action || this.actions.classList.contains('locked')) return
    slot.el.classList.remove('fire')
    void slot.el.offsetWidth
    slot.el.classList.add('fire')
    this.onAction(slot.action)
  }

  private showInfo(a: ActionDef): void {
    const { warn, open } = this.marked
    const k = h('span', '', categoryName[a.category] + (warn.has(a.id) ? ' · Er rechnet damit' : open.has(a.id) ? ' · Weg ist frei' : ''))
    k.dataset.cat = a.category
    this.info.replaceChildren(h('h3', '', a.label), k, h('p', '', a.info))
    this.info.classList.add('show')
  }

  setState(state: StateDef, actions: ActionDef[], instant: boolean, stick = ''): void {
    this.stickHint.textContent = stick ? `Seitlich halten: ${stick}` : ''
    this.where.replaceChildren(h('b', '', state.position), ` ${state.name}`)
    clearTimeout(this.swapTimer)
    const fill = (): void => {
      this.slots.forEach((s, i) => {
        const a = actions[i] ?? null
        s.action = a
        s.el.classList.toggle('empty', !a)
        s.el.classList.remove('out', 'fire', 'blocked')
        if (!a) return
        s.el.dataset.cat = a.category
        s.icon.innerHTML = icon(a.icon)
        s.label.textContent = a.label
        s.hint.textContent = a.hint
        s.el.setAttribute('aria-label', `${a.label}: ${a.hint}`)
      })
      this.paint()
      this.actions.classList.remove('swap')
      void this.actions.offsetWidth
      this.actions.classList.add('swap')
    }
    if (instant) { fill(); return }
    // Alte Tasten sind sofort tot, damit kein Doppeltipp eine fremde Aktion auslöst
    for (const s of this.slots) { s.action = null; s.el.classList.add('out') }
    this.swapTimer = window.setTimeout(fill, this.actions.querySelector('.blocked') ? 320 : 130)
  }

  /** warn: Er rechnet damit. open: Weg ist sicher frei. next: nächster Schritt im Drill */
  mark(warn: ReadonlySet<string>, open: ReadonlySet<string>, next: string | null): void {
    this.marked = { warn, open, next }
    this.paint()
  }
  private paint(): void {
    const { warn, open, next } = this.marked
    for (const { el, action: a } of this.slots) {
      el.classList.toggle('warn', !!a && warn.has(a.id))
      el.classList.toggle('open', !!a && open.has(a.id))
      el.classList.toggle('next', !!a && a.id === next)
    }
  }

  /** Geblockte Taste blinkt rot, bevor die neuen Tasten kommen */
  blocked(a: ActionDef): void {
    const s = this.slots.find((x) => x.action?.id === a.id)
    s?.el.classList.add('blocked')
  }

  /** Kurze Blende, wenn die Figuren an den Start zurückspringen */
  fade(): void { this.veil.classList.remove('run'); void this.veil.offsetWidth; this.veil.classList.add('run') }

  setBusy(busy: boolean): void { this.root.classList.toggle('busy', busy) }
  lock(on: boolean): void { this.actions.classList.toggle('locked', on) }

  say(text: string, ms = 1700): void {
    this.toast.textContent = text
    this.toast.classList.add('show')
    clearTimeout(this.toastTimer)
    this.toastTimer = window.setTimeout(() => this.toast.classList.remove('show'), ms)
  }

  private flash(title: string, sub: string, kind: string, ms: number): void {
    this.name.className = kind
    this.name.replaceChildren(h('b', '', title), h('span', '', sub))
    void this.name.offsetWidth
    this.name.classList.add('show')
    clearTimeout(this.bannerTimer)
    this.bannerTimer = window.setTimeout(() => this.name.classList.remove('show'), ms)
  }
  /** Name der erkannten Technik mit den gespielten Schritten */
  banner(name: string, steps: string): void { this.flash(name, steps, 'technique', 2300) }
  title(name: string, text: string): void { if (text) this.flash(name, text, 'intro', 3200) }

  steps(names: string[], at: number, reps: string): void {
    this.chain.hidden = !names.length
    this.chain.replaceChildren(...names.map((n, i) => h('li', i < at ? 'done' : i === at ? 'now' : '', n)), h('li', 'reps', reps))
  }

  points(p: number, why: string): void { this.say(`+${p} Punkte: ${why}`, 1900) }

  score(s: Score | null): void {
    this.board.hidden = !s
    if (!s) return
    const set = (sel: string, v: string, width = false): void => {
      if (this.last[sel] === v) return
      this.last[sel] = v
      const el = this.board.querySelector<HTMLElement>(sel)!
      if (width) el.style.transform = `scaleX(${v})`; else el.textContent = v
    }
    const t = Math.ceil(s.time)
    set('.mine b', String(s.points))
    set('.aim b', String(s.goal))
    set('.clock', `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`)
    set('.me i', (s.energy / 100).toFixed(2), true)
    set('.him i', ((s.rival ?? 0) / 100).toFixed(2), true)
    this.board.classList.toggle('duel', s.rival !== null)
    this.board.classList.toggle('late', s.time < 20)
    this.board.classList.toggle('tired', s.energy < 30)
  }

  showResult(r: Result | null): void {
    this.result.classList.toggle('show', !!r)
    this.root.classList.toggle('over', !!r)
    if (!r) return
    this.name.classList.remove('show')
    const stars = h('p', 'stars')
    if (r.stars !== undefined) {
      stars.setAttribute('aria-label', `${r.stars} von 3 Sternen`)
      stars.innerHTML = [0, 1, 2].map((i) => `<i class="${i < r.stars! ? 'on' : ''}">${icon('star')}</i>`).join('')
    }
    const box = h('div', 'card')
    box.append(...(r.stars !== undefined ? [stars] : []), h('h2', '', r.title), h('p', '', r.text))
    if (r.notes.length) { const ul = h('ul'); ul.append(...r.notes.map((n) => h('li', '', n))); box.append(ul) }
    const row = h('div', 'buttons')
    r.buttons.forEach((b, i) => {
      const el = h('button', i ? 'ghost' : 'main', b.label)
      el.addEventListener('click', () => this.onResultButton(i))
      row.append(el)
    })
    box.append(row)
    this.result.replaceChildren(box)
  }

  show(on: boolean): void { this.root.classList.toggle('hidden', !on) }
}
