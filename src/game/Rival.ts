import { fallback } from '../data/career.ts'
import { belts } from '../data/config.ts'
import type { ActionDef, Kind, Reaction, StateDef } from '../data/types.ts'

/**
 * Verteidigung des Gegners. Reine Logik ohne Grafik, damit scripts/simulate.ts sie
 * tausendfach durchspielen kann.
 *
 * Beim Betreten eines Teilzustands legt er fest, welche Wege er zumacht. Mindestens
 * einer bleibt offen. Jede Abwehr öffnet Alternativen, und die klappen dann sicher.
 */
export class Rival {
  /** 0 gar nicht bis 5 Black Belt */
  level = 1
  /** Faktor je Aktionsart, vom Gegnertyp */
  habits: Partial<Record<Kind, number>> = {}
  /** Abzug je Aktionsart durch Upgrades, 0 bis 0.4 */
  help: Partial<Record<Kind, number>> = {}
  /** 0 frisch bis 1 erschöpft */
  tired = 0
  /** Anteil der geplanten Abwehr, den der Spieler zusätzlich erkennt */
  insight = 0
  /** Kampfgeist im Wettkampf, 0 im Training: Frisch tappt er kaum, müde schon */
  resolve = 0
  random: () => number = Math.random

  /** Im Drill: Aktionen, für die er das passende Merkmal freiwillig zeigt */
  readonly always = new Set<string>()

  readonly plan = new Map<string, Reaction>()
  readonly opened = new Set<string>()
  readonly flags = new Set<string>()
  /** Geplante Abwehr, die der Spieler sehen darf */
  readonly telegraphed = new Set<string>()
  private chain: string[] = []
  private recent: string[] = []

  private get stubborn(): number { return this.resolve * (1 - this.tired) }

  restart(): void {
    this.plan.clear(); this.opened.clear(); this.flags.clear(); this.telegraphed.clear()
    this.chain = []
  }

  /** Sichtbare Aktionen: bedingte nur, wenn der Gegner das Merkmal zeigt oder gar nicht verteidigt */
  visible(actions: ActionDef[]): ActionDef[] {
    return actions.filter((a) => !a.when || this.level === 0 || this.always.has(a.id) || this.flags.has(a.when) || this.opened.has(a.id))
  }

  missingSetup(a: ActionDef): boolean {
    return !!a.needs && !a.needs.some((n) => this.chain.includes(n)) && !this.opened.has(a.id)
  }

  chance(a: ActionDef): number {
    if (this.level === 0 || !a.counters?.length || this.opened.has(a.id)) return 0
    let p = belts[this.level].reactionRate * (this.habits[a.kind] ?? 1)
    if (this.missingSetup(a)) p = this.level >= 4 ? 1 : this.level === 3 ? Math.max(p, 0.8) : p * 1.25
    if (this.level === 5) {
      // Black Belt kennt den Lieblingsweg und glaubt einzelnen Angriffen nicht
      if (this.recent.filter((r) => r === a.id).length >= 2) p = 1
      if (a.kind === 'submission' || a.kind === 'sweep') p = Math.max(p, 0.93)
    }
    if (p >= 1) return 1
    return Math.max(0.02, Math.min(0.97, p * (1 - this.tired * 0.35) * (1 - (this.help[a.kind] ?? 0))))
  }

  /** Neuer Teilzustand: Verteidigung planen */
  enter(_state: StateDef, actions: ActionDef[], why?: Reaction): void {
    this.plan.clear(); this.telegraphed.clear(); this.opened.clear(); this.flags.clear()
    for (const id of why?.opens ?? []) this.opened.add(id)
    for (const f of why?.sets ?? []) this.flags.add(f)
    const list = this.visible(actions)
    for (const a of list) {
      if (this.random() >= this.chance(a)) continue
      const known = a.counters!.filter((r) => r.level <= this.level)
      if (known.length) this.plan.set(a.id, known[Math.floor(this.random() * known.length)])
    }
    // Nie alle Wege gleichzeitig zu
    if (list.length && list.every((a) => this.plan.has(a.id))) {
      const free = [...list].sort((a, b) => this.chance(a) - this.chance(b))[0]
      this.plan.delete(free.id)
    }
    const show = Math.min(1, (this.level <= 1 ? 1 : this.level === 2 ? 0.5 : 0) + this.insight)
    for (const id of this.plan.keys()) if (this.random() < show) this.telegraphed.add(id)
  }

  /** sinceStart: Sekunden seit Beginn der letzten Bewegung. Wer schnell verkettet, kommt ihm zuvor. */
  decide(a: ActionDef, sinceStart: number, from: StateDef): Reaction | null {
    const r = this.plan.get(a.id)
    // Im Wettkampf kämpft er sich frisch oft noch aus einer guten Submission. Das kostet ihn viel Kraft.
    if (a.tap && this.level > 0 && this.random() < this.stubborn) {
      const f = fallback[from.zone]
      if (f) return { text: 'Er kämpft sich raus', level: 1, to: f.to, opens: f.opens }
    }
    if (!r || this.opened.has(a.id)) return null
    if (this.chain.length && sinceStart < belts[this.level].reactionWindow && !this.missingSetup(a)) return null
    return r
  }

  success(a: ActionDef): void {
    this.chain.push(a.id)
    if (this.chain.length > 5) this.chain.shift()
    this.recent.push(a.id)
    if (this.recent.length > 14) this.recent.shift()
  }

  blocked(a: ActionDef): void {
    this.recent.push(a.id)
    if (this.recent.length > 14) this.recent.shift()
  }
}
