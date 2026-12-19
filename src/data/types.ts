/** Datenschema. Alles in src/data ist reine Beschreibung, keine Spiellogik. */

export type Category = 'grip' | 'move' | 'defense' | 'submission'
export type GiMode = 'gi' | 'nogi'
export type IconId =
  | 'grip' | 'down' | 'up' | 'hook' | 'pull' | 'snap' | 'drag'
  | 'lock' | 'around' | 'tilt' | 'release' | 'shot' | 'leg' | 'sweepLeg' | 'lift' | 'mat'

export interface ActionDef {
  id: string
  /** Englischer BJJ-Begriff auf der Taste */
  label: string
  /** Kurze deutsche Erklärung auf der Taste */
  hint: string
  /** Längere Info beim Gedrückthalten */
  info: string
  category: Category
  icon: IconId
  /** Nur in diesem Modus sichtbar; fehlt = beide */
  mode?: GiMode
  /** Folgezustand */
  to: string
  /** Sekunden */
  duration: number
  /** Optionale Zwischenpose auf halbem Weg */
  via?: string
  /** Der Spieler läuft um den Gegner herum, statt dass der Gegner sich dreht */
  circle?: boolean
  /** Noch nicht spielbar, kommt in dieser Bauphase. `to` darf dann noch fehlen. */
  phase?: 2 | 3 | 4
}

export interface StateDef {
  id: string
  position: string
  name: string
  pose: string
  poseNoGi?: string
  /** free: beide laufen unabhängig. coupled: durch Griffe verbunden. */
  movement: 'free' | 'coupled'
  actions: ActionDef[]
}

export type Vec3 = [number, number, number]

/** Griffpunkte am Gegner (siehe figures/skeleton.ts) */
export type AnchorId =
  | 'collarL' | 'collarR' | 'nape' | 'sleeveL' | 'sleeveR' | 'wristL' | 'wristR'
  | 'tricepL' | 'tricepR' | 'bicepL' | 'bicepR' | 'scapL' | 'scapR'
  | 'lowBack' | 'lowBackL' | 'lowBackR' | 'bellyL' | 'bellyR' | 'shoulderL' | 'shoulderR'

export interface HandSpec {
  /** root: eigener Standpunkt · chest: eigener Brustkorb · sonst Griffpunkt am Partner */
  ref: 'root' | 'chest' | AnchorId
  at: Vec3
  /** Wohin der Ellbogen zeigt, im Brustkorb-Koordinatensystem */
  pole: Vec3
  /** Wohin die Handfläche zeigt, im Koordinatensystem von ref */
  palm?: Vec3
  /** 0 offen, 1 Faust */
  curl: number
}

export interface FootSpec {
  /** Punkt auf der Matte, relativ zum eigenen Standpunkt. y > 0.02 = Fuß in der Luft */
  at: Vec3
  /** Fußspitze nach außen, Grad */
  out: number
  /** Ferse anheben, Grad */
  heel?: number
  pole?: Vec3
}

export interface FighterPose {
  /** Standpunkt im Paar-Koordinatensystem: x, z, Drehung in Grad */
  root: Vec3
  pelvis: Vec3
  /** Vorbeugen, Drehen, Seitneigen in Grad */
  pelvisRot: Vec3
  spine: Vec3
  neck: Vec3
  hands: { L: HandSpec; R: HandSpec }
  feet: { L: FootSpec; R: FootSpec }
}

/** Paar-Pose: Spieler steht im Ursprung und schaut nach +z */
export interface PairPose {
  player: FighterPose
  opponent: FighterPose
}
