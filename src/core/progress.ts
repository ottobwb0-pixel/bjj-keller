import { giColors, tournaments, trainingSpots, UPGRADE_MAX, upgrades, type GiColor, type Tournament } from '../data/career.ts'
import { styles } from '../data/opponents.ts'
import { fitsMode, techniques } from '../data/techniques.ts'
import type { GiMode, Kind } from '../data/types.ts'

export interface TechniqueStat { n: number; best: number; last: number }
/** Drei Vorschläge fürs Karriere-Training */
export interface Offer { drill: string; spot: string; style: string }
interface Career {
  /** Nächstes Turnier und nächster Kampf darin */
  tournament: number
  fight: number
  trained: number
  points: number
  levels: Record<string, number>
  /** Beste Sterne je Kampf */
  stars: Record<string, number[]>
  wins: number
  taps: number
  sessions: number
  gi: string
  offer: Offer | null
}
interface Save { stats: Record<string, TechniqueStat>; career: Career }

const KEY = 'bjj-keller.progress.v1'
const empty = (): Save => ({
  stats: {},
  career: { tournament: 0, fight: 0, trained: 0, points: 0, levels: {}, stars: {}, wins: 0, taps: 0, sessions: 0, gi: 'white', offer: null },
})
const int = (v: unknown, max = 1e6): number => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0)

/** Lernfortschritt und Karriere, bleibt auf dem Gerät */
export class Progress {
  private save: Save = empty()

  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null
      if (!raw || typeof raw !== 'object') return
      for (const t of techniques) {
        const s = raw.stats?.[t.id]
        if (s) this.save.stats[t.id] = { n: int(s.n), best: int(s.best, 5), last: typeof s.last === 'number' ? s.last : 0 }
      }
      const c = raw.career
      if (!c) return
      const out = this.save.career
      out.tournament = int(c.tournament, tournaments.length)
      out.fight = int(c.fight, (tournaments[out.tournament]?.fights.length ?? 1) - 1)
      out.trained = int(c.trained); out.points = int(c.points); out.wins = int(c.wins); out.taps = int(c.taps); out.sessions = int(c.sessions)
      for (const u of upgrades) out.levels[u.id] = int(c.levels?.[u.id], UPGRADE_MAX)
      for (const t of tournaments) if (Array.isArray(c.stars?.[t.id])) out.stars[t.id] = t.fights.map((_, i) => int(c.stars![t.id][i], 3))
      if (this.giUnlocked(String(c.gi))) out.gi = String(c.gi)
      const o = c.offer
      if (o && techniques.some((t) => t.id === o.drill) && trainingSpots.some((t) => t.id === o.spot) && styles.some((t) => t.id === o.style)) out.offer = o
    } catch { /* Unlesbarer Stand: neu anfangen statt abstürzen */ this.save = empty() }
  }

  store(): void {
    try { localStorage.setItem(KEY, JSON.stringify(this.save)) } catch { /* Privater Modus */ }
  }

  get career(): Readonly<Career> { return this.save.career }
  stat(id: string): TechniqueStat | null { return this.save.stats[id] ?? null }
  get learned(): number { return Object.keys(this.save.stats).length }

  record(id: string, level: number): void {
    const s = (this.save.stats[id] ??= { n: 0, best: 0, last: 0 })
    s.n++
    s.best = Math.max(s.best, level)
    s.last = Date.now()
    this.store()
  }

  /** Das anstehende Turnier; null nach der Weltmeisterschaft */
  get next(): Tournament | null { return tournaments[this.save.career.tournament] ?? null }
  get belt(): number { return (this.next ?? tournaments[tournaments.length - 1]).belt }
  get trainingLeft(): number { return this.save.career.fight > 0 ? 0 : Math.max(0, (this.next?.training ?? 0) - this.save.career.trained) }

  level(id: string): number { return this.save.career.levels[id] ?? 0 }
  cost(id: string): number { return this.level(id) + 1 }
  canBuy(id: string): boolean { return this.level(id) < UPGRADE_MAX && this.save.career.points >= this.cost(id) }
  buy(id: string): boolean {
    if (!this.canBuy(id)) return false
    this.save.career.points -= this.cost(id)
    this.save.career.levels[id] = this.level(id) + 1
    this.store()
    return true
  }
  help(): Partial<Record<Kind, number>> {
    const out: Partial<Record<Kind, number>> = {}
    for (const u of upgrades) for (const [k, v] of Object.entries(u.help ?? {})) out[k as Kind] = v * this.level(u.id)
    return out
  }

  giUnlocked(id: string): boolean {
    return id === 'white' || tournaments.some((t, i) => t.gi === id && i < this.save.career.tournament)
  }
  get gi(): GiColor { return giColors.find((g) => g.id === this.save.career.gi) ?? giColors[0] }
  wearGi(id: string): void { if (this.giUnlocked(id)) { this.save.career.gi = id; this.store() } }

  /** Selten geübte Techniken zuerst, dazu eine Position und ein Gegnertyp */
  offer(mode: GiMode): Offer {
    const c = this.save.career
    const fits = c.offer && techniques.some((t) => t.id === c.offer!.drill && fitsMode(t, mode))
    if (!c.offer || !fits) {
      const list = techniques.filter((t) => fitsMode(t, mode)).map((t) => ({ t, w: (this.stat(t.id)?.n ?? 0) + Math.random() * 2 })).sort((a, b) => a.w - b.w)
      const any = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)]
      c.offer = { drill: list[0].t.id, spot: any(trainingSpots).id, style: any(this.next ? this.next.fights.map((f) => f.style) : styles.map((s) => s.id)) }
      this.store()
    }
    return c.offer
  }

  trainingDone(points: number): void {
    const c = this.save.career
    c.trained++; c.sessions++; c.points += points; c.offer = null
    this.store()
  }

  /** Sieg eintragen. Antwort: Punkte und was er ausgelöst hat */
  fightWon(tournament: number, fight: number, stars: number, tapped: boolean): { points: number; tournamentWon: boolean; promoted: boolean; gi: GiColor | null } {
    const c = this.save.career, t = tournaments[tournament]
    const row = (c.stars[t.id] ??= t.fights.map(() => 0))
    const better = Math.max(0, stars - row[fight])
    row[fight] = Math.max(row[fight], stars)
    c.wins++
    if (tapped) c.taps++
    // Wiederholte Turniere geben nur Punkte für neue Sterne
    if (tournament !== c.tournament) { c.points += better; this.store(); return { points: better, tournamentWon: false, promoted: false, gi: null } }
    let points = 1 + stars
    const last = fight === t.fights.length - 1
    if (last) {
      points += 3
      const before = this.belt
      c.tournament++; c.fight = 0; c.trained = 0; c.offer = null
      c.points += points
      this.store()
      return { points, tournamentWon: true, promoted: this.belt > before, gi: giColors.find((g) => g.id === t.gi) ?? null }
    }
    c.fight = fight + 1
    c.points += points
    this.store()
    return { points, tournamentWon: false, promoted: false, gi: null }
  }
}
