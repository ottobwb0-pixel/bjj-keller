import type { Kind } from './types.ts'

/** Gegnertyp: Was er gut verteidigt, was nicht, und wie er den Kampf eröffnet. Angreifen kann er nie. */
export interface Style {
  id: string
  name: string
  /** Ein Satz, wie er kämpft */
  about: string
  /** Was gegen ihn hilft */
  tip: string
  /** Faktor auf seine Abwehr je Aktionsart. Über 1 = stark, unter 1 = schwach */
  habits: Partial<Record<Kind, number>>
  /** Er geht nach dem Start im Stand freiwillig in diese Position */
  opening?: { to: string; via?: string; text: string }
}

export const styles: Style[] = [
  { id: 'allround', name: 'Allrounder', about: 'Kann alles ordentlich, nichts überragend.', tip: 'Wechsel oft die Richtung, dann kommt er nicht hinterher.', habits: {} },
  {
    id: 'guard-puller', name: 'Guard Puller', about: 'Setzt sich sofort hin und zieht dich in seine Closed Guard. Passen ist bei ihm schwer.',
    tip: 'Griffe lösen, Haltung, Knie in die Mitte. Nach dem Pass ist er schwach.',
    habits: { pass: 1.45, setup: 1.15, control: 0.7, submission: 0.75 }, opening: { to: 'cgt.inside', via: 'pull-mid~', text: 'Er zieht Guard' },
  },
  {
    id: 'wrestler', name: 'Wrestler', about: 'Sprawlt fast jeden Takedown weg und bleibt auf den Beinen.',
    tip: 'Zieh selbst Guard. Von unten kennt er sich kaum aus.',
    habits: { takedown: 1.6, escape: 1.1, sweep: 0.75, submission: 0.7 },
  },
  {
    id: 'judoka', name: 'Judoka', about: 'Starke Griffe und guter Stand. Am Boden geht er gern in die Turtle.',
    tip: 'Geh über Level Change an die Beine. Seine Turtle ist offen für den Rücken.',
    habits: { grip: 1.5, takedown: 1.3, control: 0.75, pass: 0.75 },
  },
  {
    id: 'half-guard', name: 'Half-Guard-Spieler', about: 'Setzt sich in die Half Guard und hält den Knee Shield stur dagegen.',
    tip: 'Erst Crossface oder Underhook, dann flach machen. Nie ohne Kontrolle passen.',
    habits: { pass: 1.35, grip: 1.2, takedown: 0.7, submission: 0.85 }, opening: { to: 'ht.shield', via: 'pull-mid~', text: 'Er setzt sich in die Half Guard' },
  },
  {
    id: 'turtle', name: 'Schildkröte', about: 'Macht sich klein, geht auf die Knie und schützt den Hals.',
    tip: 'Lauf um ihn herum: Front Headlock, Crucifix oder Rücken.',
    habits: { control: 1.3, submission: 1.2, takedown: 0.6, pass: 0.7 }, opening: { to: 'tt.base', text: 'Er geht in die Turtle' },
  },
  {
    id: 'scrambler', name: 'Scrambler', about: 'Ist immer in Bewegung und rutscht aus Positionen raus.',
    tip: 'Sei schnell. Direkt nach einer gelungenen Aktion kommt er nicht mit.',
    habits: { control: 1.4, sweep: 1.25, takedown: 1.1, submission: 0.75, pass: 0.85 },
  },
  {
    id: 'iron-neck', name: 'Betonhals', about: 'Tappt fast nie. Jede Submission wird zäh.',
    tip: 'Sammel Punkte mit Positionen oder kombiniere zwei Submissions.',
    habits: { submission: 1.6, sweep: 0.8, pass: 0.8, control: 0.8 },
  },
  {
    id: 'pressure', name: 'Druckpasser', about: 'Schwer, breiter Stand und kaum zu sweepen.',
    tip: 'Takedowns und Arm Drags gehen gut, Sweeps nur mit gebrochener Haltung.',
    habits: { sweep: 1.5, escape: 1.35, takedown: 0.8, control: 0.85 },
  },
]

export const styleById = (id: string): Style => styles.find((s) => s.id === id) ?? styles[0]
