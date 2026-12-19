import type { ActionDef, GiMode, StateDef } from './types.ts'
import { guardStates } from './guard.ts'
import { guardTopStates, halfStates } from './passing.ts'
import { backStates, mountStates, sideStates, turtleStates } from './pins.ts'
import { standStates } from './stand.ts'

export const START_STATE = 'stand.neutral'

const all = [...standStates, ...guardStates, ...guardTopStates, ...halfStates, ...sideStates, ...mountStates, ...backStates, ...turtleStates]
export const states: Record<string, StateDef> = Object.fromEntries(all.map((s) => [s.id, s]))
/** Für den Validator: doppelte Kennungen fallen sonst nicht auf */
export const stateCount = all.length

export const actionsFor = (state: StateDef, mode: GiMode): ActionDef[] =>
  state.actions.filter((a) => !a.mode || a.mode === mode)

export const poseFor = (state: StateDef, mode: GiMode): string =>
  mode === 'nogi' && state.poseNoGi ? state.poseNoGi : state.pose

/** Kürzester Weg von einem Teilzustand zu einer Aktion: die erste Taste auf diesem Weg */
export function nextTowards(from: string, goal: (a: ActionDef) => boolean, mode: GiMode, usable: (a: ActionDef) => boolean): string | null {
  const seen = new Set([from])
  let front: { state: string; first: string | null }[] = [{ state: from, first: null }]
  while (front.length) {
    const next: typeof front = []
    for (const { state, first } of front) {
      const list = actionsFor(states[state], mode).filter((a) => (first === null ? usable(a) : !a.when))
      const hit = list.find(goal)
      if (hit) return first ?? hit.id
      for (const a of list) {
        if (a.tap || seen.has(a.to)) continue
        seen.add(a.to)
        next.push({ state: a.to, first: first ?? a.id })
      }
    }
    front = next
  }
  return null
}

/** Tastenname zu einem Technikschritt; 'a|b' ist je nach Modus eine andere Aktion */
export function stepLabel(step: string, mode: GiMode): string {
  for (const id of step.split('|')) for (const s of Object.values(states)) {
    const a = s.actions.find((x) => x.id === id && (!x.mode || x.mode === mode))
    if (a) return a.label
  }
  return step
}
