/** Datenschema. Alles in src/data ist reine Beschreibung, keine Spiellogik. */

export type Category = 'grip' | 'move' | 'defense' | 'submission'
export type GiMode = 'gi' | 'nogi'
export type IconId =
  | 'grip' | 'down' | 'up' | 'hook' | 'pull' | 'snap' | 'drag'
  | 'lock' | 'around' | 'tilt' | 'release' | 'shot' | 'leg' | 'sweepLeg' | 'lift' | 'mat'
  | 'frame' | 'hip' | 'bridge' | 'knee' | 'choke' | 'armbar' | 'triangle' | 'twist' | 'shield' | 'press' | 'roll' | 'elbows' | 'guard'

/** Art der Aktion: steuert Gegnertypen, Punkte und Upgrades */
export type Kind = 'grip' | 'takedown' | 'sweep' | 'pass' | 'control' | 'escape' | 'submission' | 'setup'

/** Was der Gegner gegen eine Aktion tun kann. Er verteidigt nur, er greift nie an. */
export interface Reaction {
  /** Erklärung im Spiel: "Er richtet sich auf" */
  text: string
  /** Ab welcher Stufe er das kann: 1 White bis 5 Black */
  level: number
  /** Teilzustand nach der Abwehr; fehlt = bleibt, wo er ist */
  to?: string
  /** Merkmale, die danach gelten, z. B. "hand-posted" */
  sets?: string[]
  /** Aktionen, die jetzt sicher klappen */
  opens: string[]
}

export interface ActionDef {
  id: string
  /** Englischer BJJ-Begriff auf der Taste */
  label: string
  /** Kurze deutsche Erklärung auf der Taste */
  hint: string
  /** Längere Info beim Gedrückthalten */
  info: string
  category: Category
  kind: Kind
  icon: IconId
  /** Nur in diesem Modus sichtbar; fehlt = beide */
  mode?: GiMode
  /** Folgezustand. Bei einer Submission der Zustand, aus dem es ohne Reset weiterginge. */
  to: string
  /** Sekunden */
  duration: number
  /** Optionale Zwischenpose auf halbem Weg */
  via?: string
  /** Der Spieler läuft um den Gegner herum, statt dass der Gegner sich dreht */
  circle?: boolean
  /** Submission: Endpose, danach tappt der Gegner ab */
  tap?: string
  counters?: Reaction[]
  /** Eine dieser Aktionen sollte vorher geklappt haben. Ab Purple Belt wird sonst meist, ab Brown Belt immer geblockt. */
  needs?: string[]
  /** Erscheint nur, wenn der Gegner dieses Merkmal gezeigt hat (bei "Gar nicht" immer) */
  when?: string
}

export type Role = 'stand' | 'top' | 'bottom'
/** Wertung im Wettkampf */
export type Zone = 'stand' | 'guard' | 'guard-top' | 'half' | 'half-top' | 'side' | 'side-top' | 'kob' | 'mount' | 'mount-top' | 'back' | 'back-top' | 'turtle' | 'turtle-top' | 'legs'

export interface StateDef {
  id: string
  position: string
  name: string
  role: Role
  zone: Zone
  pose: string
  poseNoGi?: string
  /** free: beide laufen unabhängig. coupled: durch Griffe verbunden. ground: Bodenkampf. */
  movement: 'free' | 'coupled' | 'ground'
  actions: ActionDef[]
  /** Joystick zur Seite löst diese Bewegung aus, z. B. Winkel in der Guard */
  stick?: ActionDef
}
export type Vec3 = [number, number, number]

/** Griffpunkte am Gegner (siehe figures/skeleton.ts) */
export type AnchorId =
  | 'collarL' | 'collarR' | 'nape' | 'sleeveL' | 'sleeveR' | 'wristL' | 'wristR'
  | 'tricepL' | 'tricepR' | 'bicepL' | 'bicepR' | 'scapL' | 'scapR'
  | 'lowBack' | 'lowBackL' | 'lowBackR' | 'bellyL' | 'bellyR' | 'shoulderL' | 'shoulderR'
  | 'head' | 'headL' | 'headR' | 'throat' | 'chestMid' | 'backMid' | 'armpitL' | 'armpitR' | 'ribL' | 'ribR'
  | 'elbowL' | 'elbowR' | 'handL' | 'handR' | 'hipL' | 'hipR' | 'thighL' | 'thighR' | 'thighInL' | 'thighInR'
  | 'kneeL' | 'kneeR' | 'hamL' | 'hamR' | 'shinL' | 'shinR' | 'ankleL' | 'ankleR' | 'footL' | 'footR'

export interface HandSpec {
  /** root: eigener Standpunkt · chest: eigener Brustkorb · own.x: am eigenen Körper · sonst Griffpunkt am Partner */
  ref: 'root' | 'chest' | AnchorId | `own.${AnchorId}`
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
  /** Bodenkampf: at ist der Knöchel, nicht die Sohle, bezogen auf root oder einen Griffpunkt am Partner */
  ref?: 'root' | AnchorId
  free?: boolean
  /** Ungefährer Kniepunkt relativ zum eigenen Standpunkt */
  knee?: Vec3
  /** Fußgelenk strecken, Grad. 0 = rechter Winkel zum Schienbein */
  flex?: number
}

export interface FighterPose {
  /** Standpunkt im Paar-Koordinatensystem: x, z, Drehung in Grad */
  root: Vec3
  pelvis: Vec3
  /** Vorbeugen, Drehen, Seitneigen, Drehung um die eigene Längsachse in Grad. Rückenlage: Vorbeugen -90 */
  pelvisRot: Vec3 | [number, number, number, number]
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
