/**
 * Spielt tausende Runden ohne Grafik: npm run simulate
 * Beweist, dass es auf jeder Stufe und gegen jeden Gegnertyp immer einen Weg gibt,
 * und zeigt, wie unterschiedlich sich die Stufen anfühlen.
 */
import { drain, FIGHT_TIME, resolveByLevel, SWEEP_POINTS, TAKEDOWN_POINTS, upgrades, zonePoints } from '../src/data/career.ts'
import { belts } from '../src/data/config.ts'
import { actionsFor, states } from '../src/data/graph.ts'
import { styles } from '../src/data/opponents.ts'
import { starts } from '../src/data/starts.ts'
import type { ActionDef, GiMode, Kind } from '../src/data/types.ts'
import { Rival } from '../src/game/Rival.ts'

let seed = 7
const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const pick = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)]
const goals: Record<string, number> = { submission: 5, sweep: 4, pass: 4, takedown: 4, control: 3, escape: 3, grip: 2, setup: 2 }

let problems = 0
/** skill: 0 drückt wahllos, 1 nutzt offene Wege und Vorbereitung */
function play(level: number, styleId: number, mode: GiMode, skill: number, upgrade: number, fight = false): { time: number; points: number; tap: boolean; blocked: number; moves: number } {
  const rival = new Rival()
  rival.random = rnd
  rival.level = level
  rival.habits = styles[styleId].habits
  for (const u of upgrades) for (const [k, v] of Object.entries(u.help ?? {})) rival.help[k as Kind] = v * upgrade
  rival.insight = upgrade * 0.12
  if (fight) rival.resolve = resolveByLevel[level]
  const tire = (n: number): void => { if (fight) rival.tired = Math.min(1, rival.tired + n) }
  let state = states[styles[styleId].opening?.to ?? 'stand.neutral']
  if (skill === 0) state = states[pick(starts).id]
  rival.restart(); rival.enter(state, actionsFor(state, mode))
  let time = 0, points = 0, blocked = 0, moves = 0
  const scored = new Set<string>()
  while (time < FIGHT_TIME) {
    const list = rival.visible(actionsFor(state, mode))
    if (!list.length) { problems++; console.error(`Keine Taste in ${state.id} (${mode}, Stufe ${level})`); break }
    if (list.every((a) => rival.plan.has(a.id) && !rival.opened.has(a.id))) { problems++; console.error(`Alle Wege zu in ${state.id}`) }
    let a: ActionDef = pick(list)
    if (skill === 1 && rnd() < 0.85) {
      const value = (x: ActionDef): number => goals[x.kind] + (rival.opened.has(x.id) ? 6 : 0) - (rival.telegraphed.has(x.id) ? 7 : 0) - (rival.missingSetup(x) ? 4 : 0) + rnd() * 2.5
      a = [...list].sort((x, y) => value(y) - value(x))[0]
    }
    const think = skill === 1 ? 0.5 + rnd() * 0.9 : 1.4
    moves++
    time += a.duration + think
    tire((a.duration + think) * drain.second)
    const r = rival.decide(a, a.duration + think, state)
    if (r) {
      tire(a.tap ? drain.submission : drain.blocked)
      blocked++; rival.blocked(a)
      state = states[r.to ?? state.id]
      rival.enter(state, actionsFor(state, mode), r)
      continue
    }
    rival.success(a)
    if (a.tap) return { time, points, tap: true, blocked, moves }
    const before = state
    state = states[a.to]
    if (a.kind === 'takedown' && before.zone === 'stand' && state.zone !== 'stand') points += TAKEDOWN_POINTS
    if (a.kind === 'sweep' && before.role === 'bottom' && state.role === 'top') points += SWEEP_POINTS
    const z = zonePoints[state.zone]
    if (z && before.zone !== state.zone && !scored.has(state.zone)) { points += z; tire(z * drain.point); scored.add(state.zone) }
    if (state.role !== 'top') scored.clear()
    rival.enter(state, actionsFor(state, mode))
  }
  return { time, points, tap: false, blocked, moves }
}

const ROUNDS = Number(process.env.ROUNDS ?? 120)
for (const [label, skill, upgrade, fight] of [['Training, wahllos', 0, 0, false], ['Training, überlegt', 1, 0, false], ['Wettkampf, wahllos', 0, 0, true], ['Wettkampf, überlegt', 1, 0, true], ['Wettkampf, überlegt mit Upgrades 3', 1, 3, true]] as const) {
  console.log(`\n${label}`)
  for (let level = 0; level < belts.length; level++) {
    const all = styles.flatMap((_, s) => (['gi', 'nogi'] as GiMode[]).flatMap((m) => Array.from({ length: ROUNDS }, () => play(level, s, m, skill, upgrade, fight))))
    const avg = (f: (x: (typeof all)[number]) => number): number => all.reduce((n, x) => n + f(x), 0) / all.length
    console.log(`${belts[level].name.padEnd(12)} Submission in ${(avg((x) => +x.tap) * 100).toFixed(0).padStart(3)} %  nach ${avg((x) => x.time).toFixed(0).padStart(3)} s  Punkte ${avg((x) => x.points).toFixed(1).padStart(4)}  geblockt ${(avg((x) => x.blocked / x.moves) * 100).toFixed(0).padStart(2)} %`)
  }
}
// Jeder Teilzustand einzeln auf der härtesten Stufe: Es bleibt immer ein Weg offen
for (const mode of ['gi', 'nogi'] as GiMode[]) for (const s of Object.values(states)) for (const style of styles) for (let i = 0; i < 40; i++) {
  const r = new Rival()
  r.random = rnd; r.level = 5; r.habits = style.habits
  r.enter(s, actionsFor(s, mode))
  const list = r.visible(actionsFor(s, mode))
  if (!list.some((a) => !r.decide(a, 99, s))) { problems++; console.error(`Kein Weg: ${s.id} ${mode} ${style.id}`) }
}
console.log(problems ? `\nFEHLER: ${problems}` : '\nOK: In jedem Teilzustand gibt es auf jeder Stufe einen Weg.')
process.exit(problems ? 1 : 0)
