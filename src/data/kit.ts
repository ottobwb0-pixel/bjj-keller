import type { ActionDef, Category, IconId, Kind, Reaction } from './types.ts'

const category: Record<Kind, Category> = {
  grip: 'grip', takedown: 'move', sweep: 'move', pass: 'move', control: 'move', setup: 'move', escape: 'defense', submission: 'submission',
}

type Extra = Partial<Pick<ActionDef, 'mode' | 'via' | 'circle' | 'tap' | 'counters' | 'needs' | 'when' | 'category'>>

/** Kurzschreibweise für eine Aktion */
export const act = (
  id: string, label: string, hint: string, kind: Kind, icon: IconId, to: string, duration: number, info: string, extra: Extra = {},
): ActionDef => ({ id, label, hint, kind, icon, to, duration, info, category: category[kind], ...extra })

/** Gegnerreaktion: Text, ab Stufe, was sie öffnet, wohin sie führt */
export const re = (text: string, level: number, opens: string[], to?: string, sets?: string[]): Reaction => ({ text, level, opens, to, sets })

/** Gleiche Aktion mit anderem Ziel oder anderen Reaktionen */
export const vary = (a: ActionDef, change: Partial<ActionDef>): ActionDef => ({ ...a, ...change })
