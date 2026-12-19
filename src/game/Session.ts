import type { Progress } from '../core/progress.ts'
import type { Settings } from '../core/settings.ts'
import type { Sound } from '../core/Sound.ts'
import { drain, effort, FIGHT_TIME, resolveByLevel, SWEEP_POINTS, TAKEDOWN_POINTS, tournaments, trainingSpots, zonePoints } from '../data/career.ts'
import { belts } from '../data/config.ts'
import { nextTowards, states, stepLabel } from '../data/graph.ts'
import { styleById, type Style } from '../data/opponents.ts'
import { fitsMode, recognize, stepMatches, techniques, type Technique } from '../data/techniques.ts'
import type { ActionDef, StateDef, Zone } from '../data/types.ts'
import type { Hud } from '../ui/Hud.ts'
import type { Match } from './Match.ts'

export type Plan =
  | { kind: 'free' }
  | { kind: 'escape'; start: string }
  | { kind: 'drill'; technique: string; career?: boolean }
  | { kind: 'spot'; spot: string }
  | { kind: 'spar'; style: string }
  | { kind: 'fight'; tournament: number; fight: number }

export interface Result {
  title: string
  text: string
  stars?: number
  notes: string[]
  /** Erste Taste ist die empfohlene */
  buttons: { label: string; plan: Plan | 'menu' }[]
}

const REPS = 3
const SPAR_GOAL = 6
const SPAR_TIME = 120
const stuck: Zone[] = ['mount', 'side', 'back', 'turtle', 'legs']

/** Spielmodi: Was zählt, wann ist Schluss, was wird belohnt. Die Bewegung selbst macht Match. */
export class Session {
  plan: Plan = { kind: 'free' }
  running = false
  onResult: (r: Result) => void = () => {}
  /** Gürtel- und Gi-Farben anpassen: Spielergürtel, Gegnergürtel */
  onLook: (player: number, rival: number) => void = () => {}

  points = 0
  energy = 100
  time = 0
  goal = 0

  private chain: string[] = []
  private scored = new Set<Zone>()
  private drill: Technique | null = null
  private step = 0
  private reps = 0
  private style: Style = styleById('allround')
  private idle = 0
  private pause = 0
  private afterPause: () => void = () => {}
  private ended = false
  private tapped = false
  private breath = 0
  private started = 0

  private readonly match: Match
  private readonly hud: Hud
  private readonly sound: Sound
  private readonly progress: Progress
  private readonly settings: Settings

  constructor(match: Match, hud: Hud, sound: Sound, progress: Progress, settings: Settings) {
    this.match = match; this.hud = hud; this.sound = sound; this.progress = progress; this.settings = settings
    match.onChange = (state, actions, a) => this.show(state, actions, a)
    match.onReady = () => {
      hud.setBusy(false)
      this.marks()
      // Nach einer Abwehr gibt es im Drill manchmal keinen Weg mehr zur Technik
      if (this.drill && this.running && this.pause <= 0 && this.step < this.drill.steps.length && !match.busy && !this.nextAction()) {
        hud.say('Von hier geht es nicht weiter. Zurück zum Start.', 1600)
        this.hold(1.5, () => this.restart())
      }
    }
    match.onStart = (a) => this.acting(a)
    match.onBlocked = (a, r, missing) => {
      if (this.timed) { this.energy -= effort[a.kind] * 0.3; this.tire(a.tap ? drain.submission : drain.blocked) }
      hud.blocked(a)
      sound.play('block', 0.16)
      if (settings.explain) hud.say(missing && this.level >= 3 ? `${r.text}. Es fehlt die Vorbereitung.` : `${r.text}.`, 2300)
    }
    match.onDone = (a, from, to) => this.done(a, from, to)
    match.onTap = () => { sound.play('tap', 0.35); this.tapped = true }
    match.onTapEnd = () => this.tapEnd()
  }

  private get timed(): boolean { return this.plan.kind === 'fight' || this.plan.kind === 'spar' || this.plan.kind === 'spot' }
  private get career(): boolean { return this.timed || (this.plan.kind === 'drill' && !!this.plan.career) }
  get level(): number { return this.match.rival.level }

  start(plan: Plan): void {
    const { match, settings, progress } = this, r = match.rival
    this.plan = plan
    this.ended = false; this.tapped = false; this.running = true
    this.pause = 0; this.idle = 0; this.reps = 0; this.points = 0; this.energy = 100
    this.drill = null
    this.style = styleById('allround')
    r.always.clear()
    r.resolve = 0; r.tired = 0
    r.level = Math.max(0, belts.findIndex((b) => b.id === settings.belt))
    this.time = 0; this.goal = 0
    let start = 'stand.neutral', title = 'Los'

    if (plan.kind === 'free') {
      start = states[settings.start] ? settings.start : start
      this.style = styleById(settings.style)
    } else if (plan.kind === 'escape') start = plan.start
    else if (plan.kind === 'drill') {
      this.drill = techniques.find((t) => t.id === plan.technique) ?? techniques[0]
      start = this.drill.start
      for (const s of this.drill.steps) for (const id of s.split('|')) r.always.add(id)
      title = this.drill.name
      if (plan.career) r.level = Math.min(progress.belt, 2)
    } else if (plan.kind === 'spot') {
      const spot = trainingSpots.find((s) => s.id === plan.spot) ?? trainingSpots[0]
      start = spot.start
      r.level = progress.belt
      this.goal = SPAR_GOAL; this.time = SPAR_TIME
      title = spot.name
    } else if (plan.kind === 'spar') {
      this.style = styleById(plan.style)
      r.level = progress.belt
      this.goal = SPAR_GOAL; this.time = SPAR_TIME
      title = this.style.name
    } else {
      const f = tournaments[plan.tournament].fights[plan.fight]
      this.style = styleById(f.style)
      r.level = f.level
      r.resolve = resolveByLevel[f.level]
      this.goal = f.goal; this.time = FIGHT_TIME
      title = `${f.name} · ${this.style.name}`
      this.sound.play('gong')
    }
    r.habits = this.style.habits
    r.help = this.career ? progress.help() : {}
    r.insight = this.career ? progress.level('vision') * 0.12 : 0
    match.pace = 1
    this.started = 0
    this.onLook(this.career ? progress.belt : 1, r.level)
    match.startState = start
    this.restart()
    this.hud.title(title, plan.kind === 'fight' || plan.kind === 'spar' ? this.style.tip : this.drill?.desc ?? '')
    this.score()
  }

  /** Neue Runde in derselben Aufgabe */
  private restart(): void {
    this.chain = []; this.scored.clear(); this.step = 0; this.idle = 0; this.tapped = false
    this.hud.fade()
    this.match.freeze(false)
    this.match.reset()
    this.drillBar()
  }

  private tire(n: number): void { const r = this.match.rival; if (this.plan.kind === 'fight') r.tired = Math.min(1, r.tired + n) }

  private acting(a: ActionDef): void {
    this.idle = 0
    const { sound } = this
    sound.play(a.kind === 'grip' ? 'grip' : 'move')
    if (a.kind === 'takedown' || a.kind === 'sweep' || a.kind === 'pass') sound.play('breath', 0.1)
    if (this.timed) this.energy = Math.max(0, this.energy - effort[a.kind] * (1 - this.progress.level('cardio') * 0.1))
  }

  private done(a: ActionDef, from: StateDef, to: StateDef): void {
    const { sound, hud, match } = this
    this.chain.push(a.id)
    if (this.chain.length > 14) this.chain.shift()
    if (from.movement !== 'ground' && to.movement === 'ground') sound.play('mat')
    else if (a.kind === 'sweep' || a.kind === 'takedown') sound.play('mat')
    if (this.timed && !a.tap) this.rate(a, from, to)

    const t = recognize(this.chain, match.mode)
    if (t) {
      this.progress.record(t.id, match.rival.level)
      if (this.settings.showNames) hud.banner(t.name, this.stepNames(t))
      sound.play('done', a.tap ? 0.1 : 0)
    } else if (a.tap && this.settings.showNames) hud.banner(a.label, '')

    if (this.drill) this.advance(a)
    if (this.plan.kind === 'escape' && stuck.includes(states[this.plan.start].zone) && !stuck.includes(to.zone)) {
      this.reps++
      this.hold(1.5, () => this.restart())
      hud.say(`Befreit: ${this.reps}-mal`, 1800)
    }
  }

  private stepNames(t: Technique): string {
    return t.steps.length > 1 ? t.steps.map((s) => stepLabel(s, this.match.mode)).join(' → ') : ''
  }

  private advance(a: ActionDef): void {
    const d = this.drill!
    if (!stepMatches(d.steps[this.step] ?? '', a.id)) {
      // Anderer Weg: Wer später an einer passenden Stelle wieder einsteigt, macht dort weiter
      const i = d.steps.findIndex((s) => stepMatches(s, a.id))
      if (i >= 0 && i < this.step) this.step = i + 1
    } else this.step++
    this.drillBar()
    if (this.step < d.steps.length) return
    this.reps++
    this.drillBar()
    if (!a.tap) this.hold(1.7, () => this.drillNext())
  }

  private drillNext(): void {
    const d = this.drill!
    if (this.reps < REPS) { this.restart(); return }
    const career = this.plan.kind === 'drill' && this.plan.career
    if (career) {
      this.progress.trainingDone(1)
      this.finish({ title: 'Training geschafft', text: `${d.name} sitzt besser.`, notes: ['+1 Trainingspunkt'], buttons: [{ label: 'Zur Karriere', plan: 'menu' }] })
      return
    }
    const list = techniques.filter((t) => fitsMode(t, this.match.mode))
    const next = list[(list.findIndex((t) => t.id === d.id) + 1) % list.length]
    this.finish({
      title: d.name, text: `${REPS}-mal geschafft.`, notes: [],
      buttons: [{ label: `Weiter: ${next.name}`, plan: { kind: 'drill', technique: next.id } }, { label: 'Nochmal', plan: this.plan }, { label: 'Menü', plan: 'menu' }],
    })
  }

  /** Punkte wie im Turnier: Takedown 2, Sweep 2, Pass 3, Knee on Belly 2, Mount 4, Rücken 4 */
  private rate(a: ActionDef, from: StateDef, to: StateDef): void {
    let p = 0, why = ''
    if (a.kind === 'takedown' && from.zone === 'stand' && to.zone !== 'stand') { p = TAKEDOWN_POINTS; why = 'Takedown' }
    if (a.kind === 'sweep' && from.role === 'bottom' && to.role === 'top') { p = SWEEP_POINTS; why = 'Sweep' }
    // Wer wieder unten oder im Stand ist, fängt eine neue Folge an
    if (to.role !== 'top') this.scored.clear()
    const z = zonePoints[to.zone]
    const isPass = to.zone === 'side-top' && ['guard-top', 'half-top'].includes(from.zone)
    if (z && from.zone !== to.zone && !this.scored.has(to.zone) && (to.zone !== 'side-top' || isPass)) {
      p += z
      why = [why, to.zone === 'side-top' ? 'Guard Pass' : to.position.split(' ')[0] === 'Rücken' ? 'Back Control' : to.position.replace(' oben', '')].filter(Boolean).join(' + ')
    }
    if (zonePoints[to.zone]) this.scored.add(to.zone)
    if (!p) return
    this.points += p
    this.tire(p * drain.point)
    this.sound.play('point', 0.05)
    this.hud.points(p, why)
    this.score()
  }

  private tapEnd(): void {
    if (!this.running) return
    if (this.plan.kind === 'drill') { if (this.step >= this.drill!.steps.length) this.drillNext(); else this.restart(); return }
    if (this.timed) { this.decide(); return }
    this.restart()
  }

  private hold(seconds: number, then: () => void): void {
    this.match.freeze(true)
    this.hud.lock(true)
    this.pause = seconds
    this.afterPause = then
  }

  /** Kampf oder Sparring vorbei */
  private decide(): void {
    if (this.ended) return
    this.ended = true
    const { plan, progress, tapped } = this
    const won = tapped || this.points >= this.goal
    this.sound.play('gong')
    if (plan.kind !== 'fight') {
      const bonus = won ? 2 : 1
      progress.trainingDone(bonus)
      this.finish({
        title: won ? (tapped ? 'Submission' : 'Gute Runde') : 'Runde vorbei',
        text: won ? 'Starkes Sparring.' : `${this.points} Punkte. Mit ${this.goal} Punkten oder einer Submission gibt es mehr.`,
        notes: [`+${bonus} Trainingspunkt${bonus > 1 ? 'e' : ''}`], buttons: [{ label: 'Zur Karriere', plan: 'menu' }, { label: 'Noch eine Runde', plan }],
      })
      return
    }
    const t = tournaments[plan.tournament], f = t.fights[plan.fight]
    if (!won) {
      this.finish({
        title: 'Unentschieden', text: `${f.name} hält durch. Du hattest ${this.points} von ${this.goal} Punkten.`, notes: [`Tipp: ${this.style.tip}`],
        buttons: [{ label: 'Revanche', plan }, { label: 'Zur Karriere', plan: 'menu' }],
      })
      return
    }
    const stars = 1 + (tapped ? 1 : 0) + (tapped && this.points >= this.goal ? 1 : 0)
    const r = progress.fightWon(plan.tournament, plan.fight, stars, tapped)
    const notes: string[] = []
    if (r.points) notes.push(`+${r.points} Trainingspunkte`)
    if (stars < 3) notes.push(tapped ? `Dritter Stern: erst ${this.goal} Punkte, dann die Submission` : 'Zweiter Stern: Sieg durch Submission')
    if (r.gi) notes.push(`Neuer Gi: ${r.gi.name}`)
    if (r.promoted) notes.push(`Du trägst jetzt den ${belts[progress.belt].name}`)
    const replay = plan.tournament !== progress.career.tournament && !r.tournamentWon
    const next: Result['buttons'] = r.tournamentWon || replay ? [] : [{ label: `Nächster Kampf: ${t.fights[plan.fight + 1].name}`, plan: { kind: 'fight', tournament: plan.tournament, fight: plan.fight + 1 } }]
    this.finish({
      title: r.promoted ? belts[progress.belt].name : r.tournamentWon ? `${t.name} gewonnen` : tapped ? 'Sieg durch Submission' : 'Sieg nach Punkten',
      text: r.tournamentWon ? (progress.next ? `Als Nächstes: ${progress.next.name}.` : 'Du hast alles gewonnen, was es gibt.') : `${f.name} gibt dir die Hand.`,
      stars, notes, buttons: [...next, { label: 'Zur Karriere', plan: 'menu' }],
    })
  }

  private finish(r: Result): void {
    this.running = false
    this.match.freeze(true)
    this.hud.lock(true)
    this.onResult(r)
  }

  /** Aus der Spielschleife, nur solange gespielt wird */
  update(dt: number): void {
    if (!this.running) return
    const { match, hud } = this
    this.started += dt
    if (this.pause > 0) {
      this.pause -= dt
      if (this.pause <= 0) { hud.lock(false); this.afterPause() }
      return
    }
    // Gegnertyp mit eigener Eröffnung: Wer schneller ist, kommt ihm zuvor
    const o = this.style.opening
    this.idle = match.busy ? 0 : this.idle + dt
    if (o && match.state.id === 'stand.neutral' && this.idle > 2.4 && match.opponentMove(o.to, o.via)) {
      this.idle = 0
      this.sound.play('mat', 0.6)
      hud.say(`${o.text}.`, 2200)
    }
    if (!this.timed || this.ended) return
    const cardio = this.progress.level('cardio')
    this.energy = Math.min(100, this.energy + dt * (match.busy ? 1.2 : 4.5) * (1 + cardio * 0.12))
    match.pace = 0.7 + 0.3 * Math.min(1, this.energy / 35)
    this.tire(dt * drain.second)
    this.breath -= dt
    if (this.energy < 30 && this.breath <= 0) { this.breath = 1.6; this.sound.play('breath') }
    if (!this.tapped) this.time = Math.max(0, this.time - dt)
    // Eine laufende Aktion darf noch zu Ende gehen
    if (this.time <= 0 && !match.busy) this.decide()
    this.score()
  }

  private show(state: StateDef, actions: ActionDef[], a: ActionDef | null): void {
    const s = state.stick
    this.hud.setState(state, actions, !a, s && (!s.mode || s.mode === this.match.mode) ? s.label : '')
    this.hud.setBusy(true)
    this.marks()
  }

  /** Tasten markieren: geplante Abwehr, freie Wege, nächster Schritt im Drill */
  private marks(): void {
    const r = this.match.rival
    this.hud.mark(this.settings.explain ? r.telegraphed : new Set(), r.opened, this.settings.showNext ? this.nextAction() : null)
  }

  private nextAction(): string | null {
    const d = this.drill, m = this.match
    if (!d || this.step >= d.steps.length) return null
    const want = d.steps[this.step], visible = m.actions
    return nextTowards(m.state.id, (a) => stepMatches(want, a.id), m.mode, (a) => visible.includes(a))
  }

  private drillBar(): void {
    const d = this.drill
    if (!d) { this.hud.steps([], 0, ''); return }
    this.hud.steps(d.steps.map((s) => stepLabel(s, this.match.mode)), this.step, `${Math.min(this.reps, REPS)}/${REPS}`)
  }

  private score(): void {
    this.hud.score(this.timed ? { points: this.points, goal: this.goal, time: this.time, energy: this.energy, rival: this.plan.kind === 'fight' ? 100 * (1 - this.match.rival.tired) : null } : null)
  }
}
