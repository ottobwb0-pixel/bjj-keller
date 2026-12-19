import type { GiMode } from '../data/types.ts'
import type { Quality } from '../data/config.ts'
import type { View } from '../game/CameraRig.ts'

export interface Settings {
  view: View
  belt: string
  mode: GiMode
  tempo: number
  quality: Quality
  /** Gegnertyp im Training */
  style: string
  /** Startposition im Freien Rollen */
  start: string
  /** Hilfen */
  showNext: boolean
  showNames: boolean
  explain: boolean
  atmo: boolean
  effects: boolean
  showFps: boolean
}

const KEY = 'bjj-keller.settings.v1'
const defaults: Settings = {
  view: 'third', belt: 'white', mode: 'gi', tempo: 1, quality: 'high', style: 'allround', start: 'stand.neutral',
  showNext: true, showNames: true, explain: true, atmo: true, effects: true, showFps: false,
}

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>
    const out = { ...defaults }
    // Nur bekannte Felder mit passendem Typ übernehmen
    for (const k of Object.keys(defaults) as (keyof Settings)[]) {
      if (typeof raw[k] === typeof defaults[k]) Object.assign(out, { [k]: raw[k] })
    }
    return out
  } catch {
    return { ...defaults }
  }
}

export function saveSettings(s: Settings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* Privater Modus: Einstellungen gelten nur für diese Sitzung */ }
}
