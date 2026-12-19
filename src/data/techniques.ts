import type { GiMode } from './types.ts'

export interface Technique {
  id: string
  name: string
  group: Group
  /** Kurze deutsche Erklärung */
  desc: string
  /** Teilzustand, in dem der Drill beginnt */
  start: string
  /** Aktionen in Reihenfolge. "a|b": eine von beiden, z. B. Gi und No-Gi */
  steps: string[]
  mode?: GiMode
}

export const groups = ['Stand', 'Guard unten', 'Offene Guards', 'Half Guard unten', 'Passing', 'Side Control', 'Mount', 'Rücken', 'Turtle und Front Headlock', 'Escapes'] as const
export type Group = (typeof groups)[number]

const t = (group: Group, id: string, name: string, start: string, steps: string[], desc: string, mode?: GiMode): Technique => ({ id, name, group, desc, start, steps, mode })

export const techniques: Technique[] = [
  // Stand
  t('Stand', 'double-leg', 'Double Leg', 'stand.neutral', ['level-change', 'penetration-step', 'turn-corner'], 'Tief gehen, zwischen seine Beine treten, beide Beine greifen und seitlich abbiegen.'),
  t('Stand', 'double-leg-lift', 'Double Leg Lift', 'stand.neutral', ['level-change', 'penetration-step', 'lift-finish'], 'Wie der Double Leg, aber du hebst ihn zum Abschluss an.'),
  t('Stand', 'run-the-pipe', 'Run the Pipe', 'stand.neutral', ['level-change', 'single-leg', 'head-up', 'run-pipe'], 'Single Leg greifen, Kopf hoch, dann rückwärts abdrehen, bis er sich setzt.'),
  t('Stand', 'single-trip', 'Single Leg Trip', 'stand.neutral', ['level-change', 'single-leg', 'head-up', 'inside-trip-single'], 'Aus dem Single Leg das andere Standbein wegfegen.'),
  t('Stand', 'osoto-gari', 'Osoto Gari', 'stand.grips', ['kuzushi', 'osoto-gari'], 'Gleichgewicht brechen, neben ihn treten und sein Bein von außen wegsicheln.', 'gi'),
  t('Stand', 'ouchi-gari', 'Ouchi Gari', 'stand.grips', ['kuzushi', 'ouchi-gari'], 'Gleichgewicht brechen und sein Bein von innen wegsicheln.'),
  t('Stand', 'body-lock-takedown', 'Body Lock Takedown', 'stand.grips', ['underhook', 'body-lock', 'outside-trip'], 'Underhook, Hände um die Hüfte schließen und ihn über dein Bein drücken.'),
  t('Stand', 'lift-and-turn', 'Lift and Turn', 'stand.grips', ['underhook', 'body-lock', 'lift-turn'], 'Aus dem Body Lock anheben, drehen und an der Seite landen.'),
  t('Stand', 'go-behind', 'Go Behind', 'stand.grips', ['underhook', 'go-behind', 'mat-return'], 'Aus dem Underhook hinter ihn gehen und ihn zur Matte bringen.'),
  t('Stand', 'arm-drag-back', 'Arm Drag to Back', 'stand.grips', ['arm-drag', 'mat-return'], 'Arm vorbeiziehen, hinter ihn kommen und mit zur Matte nehmen.'),
  t('Stand', 'snap-down', 'Snap Down', 'stand.grips', ['snap-down', 'go-behind-fh'], 'Kopf runterreißen, in den Front Headlock und dann um ihn herum.'),
  t('Stand', 'guard-pull', 'Guard Pull', 'stand.neutral', ['grips-gi|grips-nogi', 'kuzushi', 'pull-guard'], 'Mit Griffen aus dem Gleichgewicht ziehen und dich in die Guard setzen.'),

  // Guard unten
  t('Guard unten', 'hip-bump', 'Hip Bump Sweep', 'cgb.upright', ['hip-bump'], 'Er sitzt aufrecht. Du setzt dich auf und stößt ihn mit der Hüfte um.'),
  t('Guard unten', 'scissor-sweep', 'Scissor Sweep', 'cgb.grips', ['cross-collar', 'scissor-sweep'], 'Tiefer Kragengriff, Schienbein quer, dann mit den Beinen scheren.', 'gi'),
  t('Guard unten', 'scissor-sweep-nogi', 'Scissor Sweep', 'cgb.grips', ['scissor-sweep'], 'Mit Nacken- und Handgelenkkontrolle das Schienbein quer stellen und scheren.', 'nogi'),
  t('Guard unten', 'pendulum-sweep', 'Pendulum Sweep', 'cgb.broken', ['overhook', 'pendulum-sweep'], 'Overhook festhalten, ein Bein schwingt, er kippt auf die gefangene Seite.'),
  t('Guard unten', 'armbar-guard', 'Armbar', 'cgb.broken', ['angle', 'armbar-guard'], 'Winkel ziehen, Bein über seinen Kopf, Knie zusammen und Hüfte strecken.'),
  t('Guard unten', 'high-guard-armbar', 'High Guard Armbar', 'cgb.broken', ['overhook', 'high-guard', 'armbar-guard'], 'Mit dem Overhook in die High Guard klettern und dann den Arm strecken.'),
  t('Guard unten', 'triangle', 'Triangle', 'cgb.broken', ['angle', 'shoot-leg', 'lock-triangle', 'cut-angle', 'triangle-finish'], 'Ein Arm drin, einer draußen. Figure-4 schließen, Winkel schneiden, zudrücken.'),
  t('Guard unten', 'triangle-armbar', 'Triangle Armbar', 'cgb.broken', ['angle', 'shoot-leg', 'lock-triangle', 'armbar-switch'], 'Verteidigt er das Dreieck, streckst du den Arm, der schon über dir liegt.'),
  t('Guard unten', 'omoplata', 'Omoplata', 'cgb.broken', ['angle', 'omoplata', 'hold-hip', 'omoplata-finish'], 'Bein über die Schulter, Hüfte festhalten und nach vorne lehnen.'),
  t('Guard unten', 'omoplata-sweep', 'Omoplata Sweep', 'cgb.broken', ['angle', 'omoplata', 'omoplata-sweep'], 'Rollt er nach vorne, gehst du mit und landest oben.'),
  t('Guard unten', 'kimura-guard', 'Kimura', 'cgb.posted', ['kimura-grip', 'kimura'], 'Er stützt die Hand ab. Doppelgriff, Hüfte raus und den Arm hinter den Rücken drehen.'),
  t('Guard unten', 'kimura-back-take', 'Kimura Back Take', 'cgb.posted', ['kimura-grip', 'kimura-back'], 'Den Kimura-Griff behalten und damit auf den Rücken klettern.'),
  t('Guard unten', 'guillotine', 'Guillotine', 'cgb.broken', ['head-control', 'guillotine-guard'], 'Kopf kontrollieren, Arm um den Hals, Guard zu und Hüfte strecken.'),
  t('Guard unten', 'cross-choke', 'Cross Collar Choke', 'cgb.grips', ['cross-collar', 'cross-choke-guard'], 'Beide Hände tief im Kragen, Handgelenke eindrehen und heranziehen.', 'gi'),
  t('Guard unten', 'arm-drag-guard', 'Arm Drag aus der Guard', 'cgb.grips', ['arm-drag-guard'], 'Arm quer ziehen, Hüfte raus und auf seinen Rücken.'),

  // Offene Guards
  t('Offene Guards', 'butterfly-sweep', 'Butterfly Sweep', 'bf.base', ['underhook-butterfly', 'trap-sleeve|trap-overhook', 'butterfly-sweep'], 'Underhook, freien Arm fangen, schräg abrollen und mit dem Haken heben.'),
  t('Offene Guards', 'tripod-sweep', 'Tripod Sweep', 'dlr.base', ['sleeve-ankle', 'tripod-sweep'], 'Ferse halten, Hüfte wegschieben und das andere Bein ziehen.', 'gi'),
  t('Offene Guards', 'sickle-sweep', 'Sickle Sweep', 'dlr.base', ['sleeve-ankle', 'sickle-sweep'], 'Lehnt er sich nach vorne, sichelt dein unteres Bein sein Standbein weg.', 'gi'),
  t('Offene Guards', 'dlr-back-take', 'De La Riva Back Take', 'dlr.base', ['sleeve-ankle', 'back-take-dlr'], 'Mit dem Haken sein Knie drehen und unter dem Bein durch auf den Rücken.', 'gi'),
  t('Offene Guards', 'spider-sweep', 'Spider Sweep', 'cgb.standing', ['spider-feet', 'spider-sweep'], 'Füße auf die Bizeps, ein Bein streckt, das andere fegt.', 'gi'),
  t('Offene Guards', 'lasso-sweep', 'Lasso Sweep', 'spider.base', ['lasso', 'lasso-sweep'], 'Arm einwickeln und ihn über diese Seite kippen.', 'gi'),
  t('Offene Guards', 'spider-triangle', 'Spider Triangle', 'spider.base', ['shoot-leg', 'lock-triangle', 'triangle-finish'], 'Aus der Spider Guard ein Bein über die Schulter schießen und das Dreieck schließen.', 'gi'),
  t('Offene Guards', 'double-ankle-sweep', 'Double Ankle Sweep', 'cgb.upright', ['feet-on-hips', 'double-ankle'], 'Er steht auf. Beide Knöchel halten und mit den Füßen die Hüfte wegdrücken.', 'nogi'),
  t('Offene Guards', 'slx-sweep', 'Single Leg X Sweep', 'cgb.standing', ['slx-entry', 'slx-sweep'], 'Unter sein Bein kommen, Hüfte hoch, und er fällt nach hinten.'),
  t('Offene Guards', 'slx-standup', 'Single Leg X Stand-up', 'cgb.standing', ['slx-entry', 'technical-standup'], 'Mit seinem Bein im Arm technisch aufstehen und im Single Leg weitermachen.'),
  t('Offene Guards', 'ankle-lock', 'Straight Ankle Lock', 'slx.base', ['ashi-garami', 'lock-ankle', 'hip-extension'], 'Bein fangen, Unterarm unter die Achillessehne, Hüfte strecken.'),

  // Half Guard unten
  t('Half Guard unten', 'old-school', 'Old School Sweep', 'hb.shield', ['underhook-shield', 'old-school'], 'Underhook, seinen Fuß greifen und ihn über die Seite drücken.'),
  t('Half Guard unten', 'dogfight-back', 'Dogfight Back Take', 'hb.shield', ['underhook-shield', 'come-up', 'back-take-dog'], 'Mit dem Underhook auf die Knie kommen und hinter ihn klettern.'),
  t('Half Guard unten', 'dogfight-single', 'Dogfight Single Leg', 'hb.shield', ['underhook-shield', 'come-up', 'single-leg-dog'], 'Aus dem Dogfight sein Bein greifen und aufstehen.'),
  t('Half Guard unten', 'half-recover', 'Guard zurückholen', 'hb.flat', ['frame-half', 'reguard-half'], 'Frame setzen, Hüfte raus, Knie rein und die Guard schließen.'),
  t('Half Guard unten', 'half-butterfly', 'Knee Shield zu Butterfly', 'hb.flat', ['frame-half', 'knee-shield', 'reguard-butterfly'], 'Mit Frame und Schienbein Abstand schaffen und beide Haken reinstellen.'),

  // Passing
  t('Passing', 'open-guard-pass', 'Closed Guard öffnen', 'cgt.inside', ['grip-break', 'posture-up', 'knee-middle', 'open-legs'], 'Griffe lösen, Haltung aufbauen, Knie in die Mitte und die Beine aufdrücken.'),
  t('Passing', 'standing-break', 'Stehend öffnen', 'cgt.inside', ['hands-on-hips', 'stand-up', 'push-knee'], 'Haltung, in der Guard aufstehen und ein Knie nach unten drücken.'),
  t('Passing', 'torreando', 'Torreando Pass', 'og.legs', ['pant-grips|knee-control', 'torreando'], 'Beide Beine greifen, zur Seite schieben und außen herumlaufen.'),
  t('Passing', 'knee-cut-pass', 'Knee Cut Pass', 'og.legs', ['knee-cut', 'crossface-underhook', 'slide-through'], 'Knie über den Oberschenkel, Kopf und Achsel kontrollieren, durchrutschen.'),
  t('Passing', 'leg-drag', 'Leg Drag', 'og.legs', ['pant-grips|knee-control', 'leg-drag', 'hip-pressure-drag'], 'Ein Bein quer an dir vorbeiziehen, Hüfte dagegen und an die Seite rücken.'),
  t('Passing', 'leg-drag-back', 'Leg Drag to Back', 'og.legs', ['pant-grips|knee-control', 'leg-drag', 'seatbelt-drag'], 'Dreht er sich beim Leg Drag weg, nimmst du den Rücken.'),
  t('Passing', 'over-under', 'Over-Under Pass', 'og.legs', ['pant-grips|knee-control', 'over-under'], 'Ein Arm über, einer unter sein Bein und mit Schulterdruck herumlaufen.'),
  t('Passing', 'long-step', 'Long Step Pass', 'og.legs', ['knee-cut', 'long-step'], 'Blockt er den Knee Cut, drehst du die Hüfte und steigst mit einem langen Schritt vorbei.'),
  t('Passing', 'flatten-pass', 'Flatten and Pass', 'ht.shield', ['crossface-half', 'flatten', 'free-knee'], 'In der Half Guard flach machen, Hüfte drehen und das Knie befreien.'),
  t('Passing', 'half-knee-cut', 'Half Guard Knee Cut', 'ht.shield', ['underhook-half', 'knee-cut-half'], 'Underhook gewinnen und das gefangene Knie über seinen Schenkel schneiden.'),
  t('Passing', 'half-to-mount', 'Half Guard zur Mount', 'ht.shield', ['crossface-half', 'flatten', 'step-over-half'], 'Flach machen und direkt in die Mount steigen.'),
  t('Passing', 'half-darce', 'Darce aus der Half Guard', 'ht.shield', ['crossface-half', 'flatten', 'darce-half'], 'Dreht er sich auf die Seite, geht dein Arm unter seiner Achsel zum Nacken.'),
  t('Passing', 'half-kimura', 'Kimura aus der Half Guard', 'ht.shield', ['crossface-half', 'flatten', 'kimura-half'], 'Er liegt flach. Doppelgriff am entfernten Arm und hochdrehen.'),

  // Side Control
  t('Side Control', 'americana', 'Americana', 'st.base', ['crossface-side|hip-pressure', 'americana'], 'Handgelenk auf die Matte, Ellbogen anheben.'),
  t('Side Control', 'kimura-side', 'Kimura aus Side Control', 'st.base', ['crossface-side|hip-pressure', 'kimura-side'], 'Entfernten Arm im Doppelgriff hinter seinen Rücken drehen.'),
  t('Side Control', 'side-to-mount', 'Side Control zur Mount', 'st.base', ['crossface-side|hip-pressure', 'mount'], 'Kontrollieren, dann das Knie über den Bauch schieben.'),
  t('Side Control', 'kob-mount', 'Knee on Belly zur Mount', 'st.base', ['knee-on-belly', 'mount'], 'Knie auf den Bauch und von dort direkt in die Mount.'),
  t('Side Control', 'baseball-choke', 'Baseball Bat Choke', 'st.base', ['knee-on-belly', 'baseball-choke'], 'Beide Hände am Kragen wie am Schläger, dann Richtung Kopf drehen.', 'gi'),
  t('Side Control', 'far-armbar', 'Far-Side Armbar', 'st.base', ['knee-on-belly', 'far-armbar'], 'Er drückt gegen dein Knie. Du nimmst genau diesen Arm.'),
  t('Side Control', 'kesa-arm-triangle', 'Kesa Arm Triangle', 'st.base', ['kesa-switch', 'arm-triangle-kesa'], 'Aus Kesa Gatame seinen Arm über den Hals schieben und schließen.'),
  t('Side Control', 'north-south-kimura', 'North-South Kimura', 'st.control', ['north-south', 'kimura-ns'], 'Um den Kopf laufen und den Arm im Doppelgriff drehen.'),
  t('Side Control', 'north-south-armbar', 'North-South Armbar', 'st.control', ['north-south', 'armbar-ns'], 'Hält er den Kimura, steigst du über den Kopf in den Armbar.'),

  // Mount
  t('Mount', 'mount-americana', 'Americana aus der Mount', 'mt.low', ['grapevine|hands-up', 'americana-mount'], 'Stabil sitzen, Handgelenk auf die Matte und Ellbogen heben.'),
  t('Mount', 'mount-arm-triangle', 'Arm Triangle', 'mt.low', ['grapevine|hands-up', 'arm-triangle'], 'Seinen Arm über den Hals drücken, Kopf dagegen, Arme schließen.'),
  t('Mount', 'mount-cross-choke', 'Cross Choke aus der Mount', 'mt.low', ['grapevine|hands-up', 'cross-choke-mount'], 'Beide Hände tief im Kragen, Kopf zur Matte.', 'gi'),
  t('Mount', 'ezekiel', 'Ezekiel Choke', 'mt.low', ['ezekiel'], 'Arm unter dem Kopf, Griff in den eigenen Ärmel, Faust vor den Hals.', 'gi'),
  t('Mount', 'mount-armbar', 'Mount-Armbar', 'mt.low', ['grapevine|hands-up', 'climb', 's-mount', 'armbar-mount'], 'Hochklettern, S-Mount, Bein über den Kopf und zurücklehnen.'),
  t('Mount', 'high-arm-triangle', 'High Mount Arm Triangle', 'mt.stable', ['climb', 'arm-triangle-high'], 'Aus der High Mount seinen Arm über den Hals schieben.'),
  t('Mount', 'high-cross-choke', 'High Mount Cross Choke', 'mt.stable', ['climb', 'cross-choke-high'], 'Aus der High Mount beide Hände in den Kragen.', 'gi'),
  t('Mount', 'gift-wrap', 'Gift Wrap Back Take', 'mt.low', ['gift-wrap'], 'Seinen Arm um den eigenen Kopf ziehen und auf den Rücken wechseln.'),
  t('Mount', 'technical-mount', 'Technical Mount', 'mt.stable', ['climb', 'technical-mount'], 'Dreht er sich zur Seite, gehst du über die Technical Mount auf den Rücken.'),

  // Rücken
  t('Rücken', 'rnc', 'Rear Naked Choke', 'bt.belt', ['hooks-in|body-triangle', 'hand-fight', 'rnc'], 'Haken rein, seine Hände lösen, Arm unters Kinn, Hand hinter den Kopf.'),
  t('Rücken', 'short-choke', 'Short Choke', 'bt.hooks', ['hand-fight', 'short-choke'], 'Drückt er das Kinn runter, schließt du Handfläche auf Handfläche.'),
  t('Rücken', 'bow-and-arrow', 'Bow and Arrow', 'bt.belt', ['hooks-in', 'bow-arrow'], 'Tiefer Kragengriff und Bein fassen, dann wie einen Bogen spannen.', 'gi'),
  t('Rücken', 'back-armbar', 'Armbar vom Rücken', 'bt.belt', ['hooks-in|body-triangle', 'armbar-back'], 'Verteidigt er mit beiden Händen, nimmst du einen davon.'),
  t('Rücken', 'flatten-rnc', 'RNC aus der Bauchlage', 'bt.belt', ['flatten-back', 'rnc'], 'Auf den Bauch rollen, Hüfte strecken und würgen.'),

  // Turtle und Front Headlock
  t('Turtle und Front Headlock', 'turtle-back', 'Turtle Back Take', 'tt.base', ['seatbelt-hooks'], 'Seatbelt, Haken setzen und ihn auf die Seite ziehen.'),
  t('Turtle und Front Headlock', 'clock-choke', 'Clock Choke', 'tt.base', ['clock-choke'], 'Kragen greifen, Hüfte auf den Kopf und im Kreis laufen.', 'gi'),
  t('Turtle und Front Headlock', 'crucifix', 'Crucifix Choke', 'tt.base', ['crucifix', 'crucifix-choke'], 'Einen Arm mit den Beinen fangen, den anderen mit der Hand, dann würgen.'),
  t('Turtle und Front Headlock', 'front-guillotine', 'High Elbow Guillotine', 'stand.grips', ['snap-down', 'guillotine-front'], 'Kopf runterreißen, Arm unter das Kinn, Ellbogen hoch.'),
  t('Turtle und Front Headlock', 'darce', 'Darce Choke', 'tt.base', ['front-headlock', 'darce'], 'Arm unter der Achsel durch zum Nacken und mit dem Bizeps schließen.'),
  t('Turtle und Front Headlock', 'anaconda', 'Anaconda Choke', 'tt.base', ['front-headlock', 'anaconda'], 'Vom Hals unter die Achsel, Griff schließen und rollen.'),

  // Escapes
  t('Escapes', 'upa', 'Upa', 'mb.flat', ['trap', 'upa'], 'Arm und Fuß fangen, Brücke über die Schulter, oben landen.'),
  t('Escapes', 'elbow-knee', 'Elbow-Knee Escape', 'mb.flat', ['elbows-in-mount', 'elbow-knee'], 'Ellbogen rein, Hüfte raus und das Knie durchziehen.'),
  t('Escapes', 'side-to-guard', 'Side Escape zur Guard', 'sb.flat', ['frames', 'reguard-side'], 'Frames setzen, zweimal shrimpen und die Guard schließen.'),
  t('Escapes', 'side-to-half', 'Side Escape zur Half Guard', 'sb.flat', ['frames', 'knee-in'], 'Frames setzen, Hüfte raus, Knie dazwischen.'),
  t('Escapes', 'side-to-knees', 'Side Escape auf die Knie', 'sb.flat', ['bridge-side', 'underhook-knees'], 'Brücke für Platz, Underhook holen und auf die Knie ans Bein.'),
  t('Escapes', 'back-escape', 'Back Escape', 'bb.held', ['two-on-one', 'safe-side', 'clear-hook', 'turn-in'], 'Hals schützen, Schultern auf die Matte, Haken lösen und eindrehen.'),
  t('Escapes', 'granby-roll', 'Granby Roll', 'tb.base', ['granby'], 'Über die Schultern rollen und die Guard zurückholen.'),
  t('Escapes', 'sit-out', 'Sit Out', 'tb.base', ['sit-out'], 'Bein durchschießen, rausdrehen und aufstehen.'),
  t('Escapes', 'turtle-single', 'Single Leg aus der Turtle', 'tb.base', ['single-turtle'], 'Nahes Bein greifen, Kopf hoch und aufstehen.'),
  t('Escapes', 'ankle-defense', 'Ankle-Lock-Verteidigung', 'ab.held', ['boot', 'pull-heel'], 'Zehen anziehen, Druck rausnehmen und die Ferse befreien.'),
  t('Escapes', 'ankle-standup', 'Ankle-Lock-Escape im Stand', 'ab.held', ['hand-fight-ankle', 'standup-ashi'], 'Erst den Griff lösen, dann technisch aufstehen.'),
]

export const stepMatches = (step: string, id: string): boolean => step.split('|').includes(id)
export const fitsMode = (x: Technique, mode: GiMode): boolean => !x.mode || x.mode === mode

/** Längste Technik, deren Schritte in Reihenfolge in der Kette vorkommen und die gerade fertig wurde */
export function recognize(chain: string[], mode: GiMode): Technique | null {
  let best: Technique | null = null
  for (const x of techniques) {
    if (!fitsMode(x, mode) || (best && best.steps.length >= x.steps.length)) continue
    let i = x.steps.length - 1
    if (!chain.length || !stepMatches(x.steps[i], chain[chain.length - 1])) continue
    for (let k = chain.length - 1; k >= 0 && i >= 0; k--) if (stepMatches(x.steps[i], chain[k])) i--
    if (i < 0) best = x
  }
  return best
}
