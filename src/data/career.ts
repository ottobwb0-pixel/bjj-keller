import type { Kind, Zone } from './types.ts'

/* Karriere: Turniere, Upgrades, Trainingseinheiten und Wertung. Alle Namen sind erfunden. */

export interface Fight { name: string; style: string; level: number; goal: number }
export interface Tournament {
  id: string
  name: string
  place: string
  /** Gürtel des Spielers: 1 White bis 5 Black */
  belt: number
  fights: Fight[]
  /** Trainingseinheiten, die vorher nötig sind */
  training: number
  /** Gi-Farbe als Preis */
  gi?: string
}

const f = (name: string, style: string, level: number, goal: number): Fight => ({ name, style, level, goal })

export const FIGHT_TIME = 180

export const tournaments: Tournament[] = [
  { id: 'club', name: 'Vereinsturnier', place: 'Im eigenen Keller', belt: 1, training: 1, fights: [f('Jonas', 'allround', 1, 2), f('Mehmet', 'guard-puller', 1, 3)] },
  { id: 'city', name: 'Stadtpokal', place: 'Turnhalle Nord', belt: 1, training: 2, gi: 'black', fights: [f('Lukas', 'judoka', 1, 3), f('Emil', 'turtle', 1, 4), f('Tarek', 'wrestler', 2, 4)] },
  { id: 'region', name: 'Regionalliga', place: 'Alte Markthalle', belt: 2, training: 2, fights: [f('Finn', 'half-guard', 2, 4), f('Rafael', 'scrambler', 2, 4), f('Nikolai', 'pressure', 2, 5)] },
  { id: 'harbor', name: 'Hafen Open', place: 'Lagerhaus 7', belt: 2, training: 2, gi: 'blue', fights: [f('Mateo', 'guard-puller', 2, 5), f('Sven', 'iron-neck', 2, 5), f('Dario', 'wrestler', 3, 5)] },
  { id: 'state', name: 'Landesmeisterschaft', place: 'Sporthalle West', belt: 3, training: 2, fights: [f('Karim', 'scrambler', 3, 5), f('Ben', 'turtle', 3, 5), f('Adrian', 'half-guard', 3, 6)] },
  { id: 'winter', name: 'Winter Cup', place: 'Eishalle', belt: 3, training: 3, gi: 'wine', fights: [f('Luca', 'judoka', 3, 6), f('Igor', 'pressure', 3, 6), f('Noah', 'guard-puller', 4, 6)] },
  { id: 'national', name: 'Deutsche Meisterschaft', place: 'Große Arena', belt: 4, training: 3, fights: [f('Emre', 'wrestler', 4, 6), f('Henrik', 'iron-neck', 4, 6), f('Marco', 'scrambler', 4, 7)] },
  { id: 'europe', name: 'Europa Open', place: 'Lissabon', belt: 4, training: 3, gi: 'olive', fights: [f('João', 'guard-puller', 4, 7), f('Pierre', 'half-guard', 4, 7), f('Anton', 'pressure', 4, 7), f('Viktor', 'judoka', 5, 7)] },
  { id: 'masters', name: 'Einladungsturnier', place: 'Rio', belt: 5, training: 3, fights: [f('Thiago', 'scrambler', 5, 7), f('Caio', 'guard-puller', 5, 8), f('Bruno', 'iron-neck', 5, 8)] },
  { id: 'world', name: 'Weltmeisterschaft', place: 'Finale in Los Angeles', belt: 5, training: 4, gi: 'gold', fights: [f('Kenji', 'judoka', 5, 8), f('Wyatt', 'wrestler', 5, 8), f('Leandro', 'half-guard', 5, 8), f('Der Meister', 'allround', 5, 10)] },
]

export interface GiColor { id: string; name: string; cloth: string; trim: string }
export const giColors: GiColor[] = [
  { id: 'white', name: 'Weiß', cloth: '#cfcabd', trim: '#e2dccf' },
  { id: 'black', name: 'Schwarz', cloth: '#2a2a2d', trim: '#45454a' },
  { id: 'blue', name: 'Königsblau', cloth: '#2b59b5', trim: '#4673cc' },
  { id: 'wine', name: 'Weinrot', cloth: '#6e1f2b', trim: '#8c3340' },
  { id: 'olive', name: 'Oliv', cloth: '#59603a', trim: '#737b4e' },
  { id: 'gold', name: 'Gold', cloth: '#b58a35', trim: '#d4ab57' },
]

export interface Upgrade {
  id: string
  name: string
  about: string
  /** Wirkung je Stufe, für die Anzeige */
  per: string
  help?: Partial<Record<Kind, number>>
}
/** Stufe n kostet n Punkte */
export const UPGRADE_MAX = 5
export const upgrades: Upgrade[] = [
  { id: 'grips', name: 'Griffe', about: 'Seine Abwehr gegen Griffe und Vorbereitung wird schwächer.', per: '6 % weniger Abwehr', help: { grip: 0.06, setup: 0.06 } },
  { id: 'power', name: 'Explosivität', about: 'Takedowns und Sweeps kommen öfter durch.', per: '5 % weniger Abwehr', help: { takedown: 0.05, sweep: 0.05 } },
  { id: 'pressure', name: 'Druck', about: 'Passen, Kontrolle und Escapes werden sicherer.', per: '5 % weniger Abwehr', help: { pass: 0.05, control: 0.05, escape: 0.05 } },
  { id: 'finish', name: 'Finish', about: 'Submissions sitzen fester.', per: '5 % weniger Abwehr', help: { submission: 0.05 } },
  { id: 'cardio', name: 'Kondition', about: 'Aktionen kosten weniger Kraft und du erholst dich schneller.', per: '10 % weniger Verbrauch' },
  { id: 'vision', name: 'Mattenblick', about: 'Du siehst öfter vorher, welchen Weg er zumacht.', per: '12 % mehr Hinweise' },
]

/** Wertung nach den üblichen Turnierregeln */
export const zonePoints: Partial<Record<Zone, number>> = { 'side-top': 3, kob: 2, 'mount-top': 4, 'back-top': 4 }
export const TAKEDOWN_POINTS = 2
export const SWEEP_POINTS = 2

/** Kampfgeist je Stufe und was ihn müde macht (1 = völlig erschöpft) */
export const resolveByLevel = [0, 0.6, 0.72, 0.8, 0.88, 0.95]
export const drain = { second: 0.0022, submission: 0.11, point: 0.018, blocked: 0.008 }

/** Kämpft er sich im Wettkampf aus einer Submission, geht es hier weiter: am Anfang derselben Position */
export const fallback: Partial<Record<Zone, { to: string; opens: string[] }>> = {
  guard: { to: 'cgb.upright', opens: ['open-guard', 'feet-on-hips'] },
  legs: { to: 'slx.base', opens: ['technical-standup', 'slx-sweep'] },
  'half-top': { to: 'ht.shield', opens: ['crossface-half', 'underhook-half'] },
  'side-top': { to: 'st.base', opens: ['hip-pressure', 'knee-on-belly'] },
  kob: { to: 'st.base', opens: ['crossface-side', 'kesa-switch'] },
  'mount-top': { to: 'mt.low', opens: ['grapevine', 'gift-wrap'] },
  'back-top': { to: 'bt.belt', opens: ['hooks-in', 'body-triangle'] },
  'turtle-top': { to: 'tt.base', opens: ['seatbelt-hooks', 'front-headlock'] },
}

/** Kraftverbrauch je Aktionsart, von 100 */
export const effort: Record<Kind, number> = { grip: 4, setup: 4, control: 7, pass: 9, escape: 8, takedown: 11, sweep: 11, submission: 13 }

export interface TrainingSpot { id: string; name: string; about: string; start: string }
/** Positionssparring im Training */
export const trainingSpots: TrainingSpot[] = [
  { id: 'cg-bottom', name: 'Closed Guard unten', about: 'Sweep oder Submission', start: 'cgb.upright' },
  { id: 'cg-top', name: 'Closed Guard oben', about: 'Öffnen und passen', start: 'cgt.inside' },
  { id: 'half-bottom', name: 'Half Guard unten', about: 'Raus und nach oben', start: 'hb.flat' },
  { id: 'half-top', name: 'Half Guard oben', about: 'Passen oder finishen', start: 'ht.shield' },
  { id: 'side-top', name: 'Side Control oben', about: 'Weiter zur Mount oder Submission', start: 'st.base' },
  { id: 'mount-bottom', name: 'Mount unten', about: 'Befreien und angreifen', start: 'mb.flat' },
  { id: 'back-top', name: 'Rücken oben', about: 'Den Würger finden', start: 'bt.belt' },
  { id: 'turtle-top', name: 'Turtle oben', about: 'Rücken nehmen', start: 'tt.base' },
]
