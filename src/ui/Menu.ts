import type { Progress } from '../core/progress.ts'
import type { Settings } from '../core/settings.ts'
import { giColors, tournaments, trainingSpots, UPGRADE_MAX, upgrades } from '../data/career.ts'
import { belts } from '../data/config.ts'
import { stepLabel } from '../data/graph.ts'
import { styleById, styles } from '../data/opponents.ts'
import { starts } from '../data/starts.ts'
import { fitsMode, groups, techniques, type Technique } from '../data/techniques.ts'
import type { Plan } from '../game/Session.ts'
import { button, h } from './dom.ts'
import { icon } from './icons.ts'

type Page = 'career' | 'training' | 'library' | 'settings'
interface Row { key: keyof Settings; title: string; options: [value: string, label: string][] }

const onOff: [string, string][] = [['true', 'An'], ['false', 'Aus']]
const rows: Row[] = [
  { key: 'view', title: 'Kamera', options: [['third', '3rd Person'], ['first', '1st Person']] },
  { key: 'mode', title: 'Modus', options: [['gi', 'Gi'], ['nogi', 'No-Gi']] },
  { key: 'tempo', title: 'Tempo', options: [['0.5', '0,5×'], ['0.75', '0,75×'], ['1', '1×'], ['1.25', '1,25×'], ['1.5', '1,5×']] },
  { key: 'showNext', title: 'Nächste Taste im Drill zeigen', options: onOff },
  { key: 'showNames', title: 'Technik-Namen einblenden', options: onOff },
  { key: 'explain', title: 'Gegnerreaktion erklären', options: onOff },
  { key: 'atmo', title: 'Ton: Atmosphäre', options: onOff },
  { key: 'effects', title: 'Ton: Effekte', options: onOff },
  { key: 'quality', title: 'Grafik', options: [['low', 'Niedrig'], ['medium', 'Mittel'], ['high', 'Hoch']] },
  { key: 'showFps', title: 'Bildrate anzeigen', options: onOff },
]
const pages: [Page, string, string][] = [
  ['career', 'Karriere', 'Turniere, Training, Upgrades'],
  ['training', 'Freies Training', 'Rollen und Escapes'],
  ['library', 'Bibliothek', 'Alle Techniken als Drill'],
  ['settings', 'Einstellungen', 'Kamera, Gi, Hilfen, Ton'],
]

/** Hauptmenü: links die Bereiche, rechts der Inhalt. Wird bei jedem Öffnen neu gefüllt. */
export class Menu {
  onPlay: (plan: Plan) => void = () => {}
  onContinue: () => void = () => {}
  onSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void = () => {}
  onGi: () => void = () => {}

  private readonly root = document.querySelector<HTMLElement>('#menu')!
  private readonly nav = this.root.querySelector<HTMLElement>('nav')!
  private readonly body = this.root.querySelector<HTMLElement>('#page')!
  private page: Page = 'career'
  private running = false
  private readonly settings: Settings
  private readonly progress: Progress

  constructor(settings: Settings, progress: Progress) { this.settings = settings; this.progress = progress }

  /** Es gibt nichts mehr fortzusetzen, z. B. nach dem Wechsel zwischen Gi und No-Gi */
  ended(): void { this.running = false }

  show(on: boolean, running = false): void {
    this.root.classList.toggle('hidden', !on)
    this.running = running
    if (on) this.draw()
  }
  goto(page: Page): void { this.page = page; this.draw(); this.body.scrollTop = 0 }

  private draw(): void {
    const top = this.body.scrollTop
    this.nav.replaceChildren()
    if (this.running) this.nav.append(button('go', 'Weiter', () => this.onContinue()))
    for (const [id, name, text] of pages) {
      const b = button(`tab${id === this.page ? ' on' : ''}`, '', () => this.goto(id))
      b.append(h('b', '', name), h('span', '', text))
      b.dataset.page = id
      if (id === this.page) b.setAttribute('aria-current', 'page')
      this.nav.append(b)
    }
    this.body.replaceChildren(...{ career: () => this.career(), training: () => this.training(), library: () => this.library(), settings: () => this.settingsPage() }[this.page]())
    this.body.scrollTop = top
  }

  private set<K extends keyof Settings>(key: K, value: Settings[K]): void { this.onSetting(key, value); this.draw() }

  private chips(list: [string, string][], now: string, pick: (id: string) => void): HTMLElement {
    const box = h('div', 'chips')
    for (const [id, name] of list) {
      const b = button(`chip${id === now ? ' on' : ''}`, name, () => pick(id))
      b.setAttribute('aria-pressed', String(id === now))
      box.append(b)
    }
    return box
  }

  // ---------------------------------------------------------------- Karriere
  private career(): HTMLElement[] {
    const p = this.progress, c = p.career, t = p.next, belt = belts[p.belt]
    const head = h('header', 'rank')
    const strap = h('i', 'strap')
    strap.style.setProperty('--belt', belt.color)
    strap.dataset.belt = belt.id
    const line = h('div')
    line.append(h('h2', '', belt.name), h('p', '', `${c.wins} ${c.wins === 1 ? 'Sieg' : 'Siege'}, ${c.taps} durch Submission`))
    head.append(strap, line)
    const out: HTMLElement[] = [head]

    const play = h('section', 'upnext')
    if (t) {
      const left = p.trainingLeft
      play.append(h('h3', '', t.name), h('p', 'dim', t.place))
      const list = h('ol', 'fights')
      t.fights.forEach((f, i) => {
        const li = h('li', i < c.fight ? 'done' : i === c.fight ? 'now' : '')
        const dot = h('i', 'mini')
        dot.style.setProperty('--belt', belts[f.level].color)
        li.append(dot, h('b', '', f.name), h('span', '', styleById(f.style).name), h('em', '', i < c.fight ? 'besiegt' : `Ziel: ${f.goal} Punkte`))
        list.append(li)
      })
      play.append(list)
      const f = t.fights[c.fight], s = styleById(f.style)
      if (left) play.append(h('p', 'note', `Vor dem Turnier fehl${left === 1 ? 't noch 1 Trainingseinheit' : `en noch ${left} Trainingseinheiten`}. Such dir unten eine aus.`))
      else {
        play.append(h('p', 'note', `${s.about} ${s.tip}`))
        play.append(button('go', `Kampf gegen ${f.name}`, () => this.onPlay({ kind: 'fight', tournament: c.tournament, fight: c.fight })))
      }
    } else play.append(h('h3', '', 'Alles gewonnen'), h('p', 'dim', 'Du kannst jedes Turnier wiederholen und fehlende Sterne holen.'))
    out.push(play)

    const offer = p.offer(this.settings.mode)
    const drill = techniques.find((x) => x.id === offer.drill)!, spot = trainingSpots.find((x) => x.id === offer.spot)!, style = styleById(offer.style)
    const train = h('section')
    train.append(h('h3', '', 'Training'))
    const units = h('div', 'units')
    for (const [kind, name, text, plan] of [
      ['Technik', drill.name, 'Dreimal sauber durchspielen', { kind: 'drill', technique: drill.id, career: true }],
      ['Position', spot.name, spot.about, { kind: 'spot', spot: spot.id }],
      ['Sparring', `Gegen ${style.name}`, 'Runde ab dem Stand', { kind: 'spar', style: style.id }],
    ] as [string, string, string, Plan][]) {
      const b = button('unit', '', () => this.onPlay(plan))
      b.append(h('em', '', kind), h('b', '', name), h('span', '', text))
      units.append(b)
    }
    train.append(units)
    out.push(train)

    const up = h('section')
    const title = h('h3', '', 'Upgrades')
    title.append(h('span', 'coins', `${c.points} ${c.points === 1 ? 'Trainingspunkt' : 'Trainingspunkte'}`))
    const grid = h('div', 'upgrades')
    for (const u of upgrades) {
      const n = p.level(u.id), full = n >= UPGRADE_MAX
      const b = button('upgrade', '', () => { if (p.buy(u.id)) this.draw() })
      b.disabled = !p.canBuy(u.id)
      b.dataset.id = u.id
      const pips = h('i', 'pips')
      pips.setAttribute('aria-label', `Stufe ${n} von ${UPGRADE_MAX}`)
      for (let i = 0; i < UPGRADE_MAX; i++) pips.append(h('i', i < n ? 'on' : ''))
      b.append(h('b', '', u.name), pips, h('span', '', u.about), h('em', '', full ? 'Voll ausgebaut' : `${p.cost(u.id)} ${p.cost(u.id) === 1 ? 'Punkt' : 'Punkte'}: ${u.per}`))
      grid.append(b)
    }
    up.append(title, grid)
    out.push(up)

    const gis = h('section')
    gis.append(h('h3', '', 'Dein Gi'))
    const row = h('div', 'gis')
    for (const g of giColors) {
      const free = p.giUnlocked(g.id), from = tournaments.find((x) => x.gi === g.id)
      const b = button(`gi${c.gi === g.id ? ' on' : ''}`, '', () => { p.wearGi(g.id); this.onGi(); this.draw() })
      b.disabled = !free
      const swatch = h('i')
      swatch.style.background = g.cloth
      b.append(swatch, h('b', '', g.name), h('span', '', free ? (c.gi === g.id ? 'Getragen' : 'Anziehen') : `Preis: ${from?.name ?? ''}`))
      row.append(b)
    }
    gis.append(row)
    out.push(gis)

    const past = tournaments.slice(0, c.tournament)
    if (past.length) {
      const box = h('section')
      box.append(h('h3', '', 'Gewonnene Turniere'))
      past.forEach((x, ti) => {
        const line2 = h('div', 'past')
        line2.append(h('b', '', x.name))
        const list = h('div')
        x.fights.forEach((f, fi) => {
          const n = c.stars[x.id]?.[fi] ?? 0
          const b = button('rematch', '', () => this.onPlay({ kind: 'fight', tournament: ti, fight: fi }))
          b.append(h('span', '', f.name))
          const st = h('i', 'stars')
          st.innerHTML = [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">${icon('star')}</i>`).join('')
          b.setAttribute('aria-label', `${f.name} wiederholen, ${n} von 3 Sternen`)
          b.append(st)
          list.append(b)
        })
        line2.append(list)
        box.append(line2)
      })
      out.push(box)
    }
    return out
  }

  // ---------------------------------------------------------------- Freies Training
  private beltPicker(): HTMLElement {
    const box = h('div')
    box.id = 'belts'
    for (const b of belts) {
      const el = button(`belt${b.id === this.settings.belt ? ' on' : ''}`, '', () => this.set('belt', b.id))
      el.dataset.value = b.id
      el.style.setProperty('--belt', b.color)
      el.setAttribute('aria-pressed', String(b.id === this.settings.belt))
      el.append(h('i'), h('span', '', b.name))
      box.append(el)
    }
    return box
  }

  private training(): HTMLElement[] {
    const roll = h('section')
    roll.append(h('h2', '', 'Freies Rollen'))
    for (const role of ['Stand', 'Oben', 'Unten'] as const) {
      const row = h('div', 'pick')
      row.append(h('span', '', role === 'Stand' ? 'Start' : role), this.chips(starts.filter((s) => s.role === role).map((s) => [s.id, s.name]), this.settings.start, (id) => this.set('start', id)))
      roll.append(row)
    }
    const who = h('section')
    const now = styleById(this.settings.style)
    who.append(h('h3', '', 'Gegnertyp'), this.chips(styles.map((s) => [s.id, s.name]), now.id, (id) => this.set('style', id)), h('p', 'note', `${now.about} ${now.tip}`))
    if (now.opening && this.settings.start !== 'stand.neutral') who.append(h('p', 'note', 'Seine Eröffnung siehst du nur, wenn du im Stand startest.'))
    const res = h('section')
    res.append(h('h3', '', 'Widerstand'), this.beltPicker())
    const go = button('go', 'Freies Rollen starten', () => this.onPlay({ kind: 'free' }))
    go.id = 'start'

    const esc = h('section')
    esc.append(h('h2', '', 'Escape-Drill'), h('p', 'note', 'Du startest in einer schlechten Position und kommst wieder raus. Der Widerstand von oben gilt auch hier.'))
    const units = h('div', 'units')
    for (const s of starts.filter((x) => x.escape)) {
      const b = button('unit', '', () => this.onPlay({ kind: 'escape', start: s.id }))
      b.append(h('b', '', `${s.name} unten`.replace('Ashi Garami unten', 'Ashi Garami')), h('span', '', s.escape))
      units.append(b)
    }
    esc.append(units)
    return [roll, who, res, go, esc]
  }

  // ---------------------------------------------------------------- Bibliothek
  private library(): HTMLElement[] {
    const mode = this.settings.mode, list = techniques.filter((t) => fitsMode(t, mode))
    const done = list.filter((t) => this.progress.stat(t.id)).length
    const out: HTMLElement[] = [h('h2', '', 'Technik-Bibliothek'), h('p', 'note', `${done} von ${list.length} Techniken im ${mode === 'gi' ? 'Gi' : 'No-Gi'} geschafft. Der Drill nutzt den Widerstand ${belts.find((b) => b.id === this.settings.belt)?.name ?? ''}.`)]
    for (const g of groups) {
      const items = list.filter((t) => t.group === g)
      if (!items.length) continue
      const box = h('section')
      box.append(h('h3', '', g))
      const ul = h('div', 'techniques')
      for (const t of items) ul.append(this.technique(t))
      box.append(ul)
      out.push(box)
    }
    return out
  }

  private technique(t: Technique): HTMLElement {
    const s = this.progress.stat(t.id), card = h('div', `tech${s ? '' : ' new'}`)
    const steps = t.steps.map((x) => stepLabel(x, this.settings.mode))
    const b = button('', '', () => this.onPlay({ kind: 'drill', technique: t.id }))
    const days = s ? Math.floor((Date.now() - s.last) / 864e5) : 0
    b.append(
      h('b', '', t.name), h('span', 'path', steps.join(' → ')), h('span', '', t.desc),
      h('em', '', s ? `${s.n}-mal, bis ${belts[s.best].name}, ${days < 1 ? 'zuletzt heute' : days === 1 ? 'zuletzt gestern' : `zuletzt vor ${days} Tagen`}` : 'Noch nie geschafft'),
    )
    b.dataset.technique = t.id
    card.append(b)
    return card
  }

  // ---------------------------------------------------------------- Einstellungen
  private settingsPage(): HTMLElement[] {
    const box = h('section')
    box.append(h('h2', '', 'Einstellungen'))
    for (const r of rows) {
      const row = h('div', 'row'), seg = h('div', 'seg')
      for (const [value, label] of r.options) {
        const old = this.settings[r.key], on = String(old) === value
        const el = button(on ? 'on' : '', label, () => this.set(r.key, (typeof old === 'number' ? Number(value) : typeof old === 'boolean' ? value === 'true' : value) as never))
        el.setAttribute('aria-pressed', String(on))
        el.dataset.value = value
        seg.append(el)
      }
      seg.dataset.key = r.key
      row.append(h('span', '', r.title), seg)
      box.append(row)
    }
    const res = h('section')
    res.append(h('h3', '', 'Widerstand im freien Training'), this.beltPicker(), h('p', 'note', 'In der Karriere bestimmt dein Gegner die Stufe.'))
    return [box, res]
  }
}
