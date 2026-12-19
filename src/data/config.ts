/** Zentrale Stellwerte. Reaktionsraten und -fenster sind Startwerte, aktiv ab Phase 3. */

export interface BeltLevel {
  id: string
  name: string
  color: string
  reactionRate: number
  reactionWindow: number
}

export const belts: BeltLevel[] = [
  { id: 'none', name: 'Gar nicht', color: '#8b8680', reactionRate: 0, reactionWindow: 0 },
  { id: 'white', name: 'White Belt', color: '#e9e4d8', reactionRate: 0.15, reactionWindow: 1.5 },
  { id: 'blue', name: 'Blue Belt', color: '#2f62b8', reactionRate: 0.35, reactionWindow: 1.0 },
  { id: 'purple', name: 'Purple Belt', color: '#6a3a98', reactionRate: 0.55, reactionWindow: 0.7 },
  { id: 'brown', name: 'Brown Belt', color: '#6b4226', reactionRate: 0.7, reactionWindow: 0.5 },
  { id: 'black', name: 'Black Belt', color: '#1b1a1a', reactionRate: 0.85, reactionWindow: 0.3 },
]

export type Quality = 'low' | 'medium' | 'high'

export const qualityLevels: Record<Quality, { pixelRatio: number; shadowSize: number; dust: number; shafts: boolean }> = {
  low: { pixelRatio: 1, shadowSize: 512, dust: 0, shafts: false },
  medium: { pixelRatio: 1.5, shadowSize: 1024, dust: 160, shafts: true },
  high: { pixelRatio: 2, shadowSize: 1024, dust: 320, shafts: true },
}

/** Halbe Mattenbreite minus Sicherheitsabstand für den Standpunkt */
export const MAT_HALF = 2.5
export const MAT_LIMIT = 2.15
/** Am Boden näher zur Mitte, weil liegende Körper bis zu 0,9 m über den Standpunkt hinausragen */
export const GROUND_LIMIT = 1.45
export const ROOM_HALF = 4.5
export const ROOM_HEIGHT = 2.8
