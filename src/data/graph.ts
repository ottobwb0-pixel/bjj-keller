import type { ActionDef, GiMode, StateDef } from './types.ts'
import { standStates } from './stand.ts'

export const START_STATE = 'stand.neutral'

export const states: Record<string, StateDef> = Object.fromEntries(
  [...standStates].map((s) => [s.id, s]),
)

export const actionsFor = (state: StateDef, mode: GiMode): ActionDef[] =>
  state.actions.filter((a) => !a.mode || a.mode === mode)

export const poseFor = (state: StateDef, mode: GiMode): string =>
  mode === 'nogi' && state.poseNoGi ? state.poseNoGi : state.pose
