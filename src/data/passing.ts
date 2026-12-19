import { act, re, vary } from './kit.ts'
import type { StateDef } from './types.ts'

/* Closed Guard oben, Open Guard oben und Half Guard oben und unten */

const postureUp = act('posture-up', 'Posture Up', 'Aufrichten, Rücken lang', 'setup', 'up', 'cgt.posture', 0.5,
  'Kopf über die Hüfte, Rücken gerade, Hände an seine Hüfte. Ohne Haltung kannst du die Guard nicht öffnen.', {
    counters: [re('Er zieht dich wieder runter', 1, ['grip-break', 'hands-on-hips', 'knee-middle'])],
  })
const kneeMiddle = act('knee-middle', 'Knee in the Middle', 'Knie ans Steißbein', 'pass', 'knee', 'cgt.knee', 0.65,
  'Ein Knie geht mittig an sein Steißbein, das andere Bein steht hinten raus. Jetzt hast du den Keil zum Öffnen.', {
    counters: [re('Er zieht dich runter', 1, ['stand-up', 'posture-up'])],
  })
const kneeCut = act('knee-cut', 'Knee Cut', 'Knie über den Schenkel', 'pass', 'knee', 'og.kneecut', 0.8,
  'Dein Knie schneidet über seinen Oberschenkel Richtung Matte, der Oberkörper bleibt tief und vorne.', {
    counters: [re('Er stellt das Knie dazwischen', 1, ['leg-drag', 'pant-grips', 'knee-control', 'torreando', 'long-step']), re('Er rahmt deine Schulter weg', 2, ['torreando', 'leg-drag', 'long-step'])],
  })
const legDrag = act('leg-drag', 'Leg Drag', 'Bein quer ziehen', 'pass', 'drag', 'og.legdrag', 0.8,
  'Du ziehst ein Bein quer an dir vorbei und legst deine Hüfte dagegen. Seine Beine liegen auf einer Seite und er ist verdreht.', {
    counters: [re('Er holt das Knie zurück', 1, ['knee-cut', 'over-under']), re('Er dreht sich zu dir', 2, ['knee-cut', 'torreando'])],
  })
const longStep = act('long-step', 'Long Step', 'Großer Schritt rückwärts', 'pass', 'around', 'st.base', 1.1,
  'Du drehst die Hüfte und steigst mit einem langen Schritt über seine Beine zur anderen Seite.', {
    circle: true, needs: ['knee-cut', 'pant-grips', 'knee-control', 'open-legs', 'push-knee', 'control-legs'],
  })
const slideThrough = act('slide-through', 'Slide Through', 'Knie durchziehen', 'pass', 'knee', 'st.base', 0.8,
  'Das Knie rutscht bis zur Matte, der hintere Fuß kommt frei nach. Du landest in der Side Control.', {
    circle: true, needs: ['crossface-underhook'], counters: [re('Er fängt deinen Fuß', 1, ['crossface-underhook', 'step-to-mount'], 'og.kneecut2'), re('Er holt den Underhook', 2, ['whizzer', 'flatten'], 'ht.cross', ['his-underhook'])],
  })

export const guardTopStates: StateDef[] = [
  {
    id: 'cgt.inside', position: 'Closed Guard oben', name: 'In der Guard', role: 'top', zone: 'guard-top', pose: 'cg-grips~', poseNoGi: 'cg-grips-nogi~', movement: 'ground',
    actions: [
      vary(postureUp, { needs: ['grip-break', 'hands-on-hips'], counters: [re('Er zieht dich wieder runter', 1, ['grip-break', 'hands-on-hips'])] }),
      act('grip-break', 'Grip Break', 'Seine Griffe lösen', 'escape', 'release', 'cgt.free', 0.5,
        'Beide Hände an einen Griff, dann ruckartig gegen seinen Daumen ziehen. Erst die Griffe, dann die Haltung.'),
      act('hands-on-hips', 'Hands on Hips', 'Hände auf seine Hüfte', 'setup', 'press', 'cgt.posture', 0.55,
        'Du stützt dich auf seiner Hüfte ab. Er kann nicht mehr hoch und du bekommst Platz für den Rücken.', { counters: [re('Er reißt an deinem Kragen', 2, ['grip-break'])] }),
    ],
  },
  {
    id: 'cgt.free', position: 'Closed Guard oben', name: 'Griffe gelöst', role: 'top', zone: 'guard-top', pose: 'cg-upright~', movement: 'ground',
    actions: [
      vary(postureUp, { counters: [re('Er umklammert deinen Kopf', 2, ['knee-middle'])] }),
      vary(kneeMiddle, { counters: [re('Er zieht dich runter', 1, ['posture-up'])] }),
    ],
  },
  {
    id: 'cgt.posture', position: 'Closed Guard oben', name: 'Haltung', role: 'top', zone: 'guard-top', pose: 'cg-upright~', movement: 'ground',
    actions: [
      vary(kneeMiddle, { counters: [re('Er zieht dich runter', 1, ['stand-up'])] }),
      act('stand-up', 'Stand Up', 'In der Guard aufstehen', 'pass', 'up', 'cgt.standing', 0.8,
        'Einen Ärmel festhalten, dann Fuß für Fuß aufstehen, Hüfte nach vorne. Sein Gewicht hängt jetzt an seinen Beinen.', { counters: [re('Er greift deinen Knöchel', 1, ['knee-middle'])] }),
    ],
  },
  {
    id: 'cgt.knee', position: 'Closed Guard oben', name: 'Knie in der Mitte', role: 'top', zone: 'guard-top', pose: 'cg-knee~', movement: 'ground',
    actions: [
      act('open-legs', 'Open the Guard', 'Beine aufdrücken', 'pass', 'release', 'og.legs', 0.7,
        'Du rutschst nach hinten, das Knie hält, und die Hand drückt einen Oberschenkel nach unten. Seine Knöchel gehen auf.', { counters: [re('Er klammert die Beine fester', 1, ['knee-slice-open'])] }),
      act('knee-slice-open', 'Knee Cut', 'Direkt durchschneiden', 'pass', 'knee', 'og.kneecut', 0.8,
        'Sobald die Beine aufgehen, schneidet das mittlere Knie direkt über seinen Oberschenkel.', { counters: [re('Er stellt das Knie dazwischen', 1, ['open-legs']), re('Er rutscht nach hinten', 3, ['open-legs'])] }),
    ],
  },
  {
    id: 'cgt.standing', position: 'Closed Guard oben', name: 'Stehend', role: 'top', zone: 'guard-top', pose: 'cg-stand~', movement: 'ground',
    actions: [
      act('push-knee', 'Push the Knee', 'Knie nach unten drücken', 'pass', 'press', 'og.legs', 0.7,
        'Eine Hand drückt sein Knie nach unten und du machst mit der Hüfte einen Schritt zurück. Die Guard öffnet sich.', { counters: [re('Er hält sich am Ärmel fest', 1, ['control-legs'])] }),
      act('control-legs', 'Leg Control', 'Beide Beine greifen', 'grip', 'grip', 'og.control', 0.7,
        'Du greifst beide Beine an Schienbein oder Hose und hältst sie von dir weg.', { counters: [re('Er strampelt ein Bein frei', 2, ['push-knee'])] }),
    ],
  },

  // ---------------------------------------------------------------- Open Guard oben
  {
    id: 'og.legs', position: 'Open Guard oben', name: 'Vor den Beinen', role: 'top', zone: 'guard-top', pose: 'og-legs~', movement: 'ground',
    actions: [
      act('pant-grips', 'Pant Grips', 'Hose am Knie greifen', 'grip', 'grip', 'og.control', 0.5,
        'Beide Hände greifen die Hose an den Knien. Wer die Beine lenkt, bestimmt die Passrichtung.', { mode: 'gi', counters: [re('Er tritt deine Griffe weg', 2, ['knee-cut', 'long-step'])] }),
      act('knee-control', 'Knee Control', 'Schienbeine greifen', 'grip', 'grip', 'og.control', 0.5,
        'Ohne Stoff greifst du Schienbeine oder Knöchel und führst die Beine damit.', { mode: 'nogi', counters: [re('Er zieht die Füße weg', 2, ['knee-cut', 'long-step'])] }),
      vary(kneeCut, { counters: [re('Er stellt das Knie dazwischen', 1, ['long-step', 'pant-grips', 'knee-control']), re('Er rahmt deine Schulter weg', 2, ['long-step'])] }),
      vary(longStep, { counters: [re('Er schließt die Half Guard', 1, ['crossface-half', 'knee-cut-half'], 'ht.shield'), re('Er dreht mit der Hüfte mit', 2, ['knee-cut', 'pant-grips', 'knee-control'])] }),

    ],
  },
  {
    id: 'og.control', position: 'Open Guard oben', name: 'Beine kontrolliert', role: 'top', zone: 'guard-top', pose: 'og-control~', movement: 'ground',
    actions: [
      act('torreando', 'Torreando Pass', 'Beine weg, herumlaufen', 'pass', 'around', 'st.base', 1.1,
        'Wie ein Stierkämpfer: Beine zur einen Seite schieben, selbst zur anderen Seite herumlaufen und Schulter auf die Hüfte.', {
          via: 'torreando-mid~', circle: true, needs: ['pant-grips', 'knee-control', 'control-legs'],
          counters: [re('Er holt das Knie rein', 1, ['knee-cut', 'leg-drag']), re('Er dreht die Hüfte zu dir', 2, ['leg-drag'])],
        }),
      vary(legDrag, { counters: [re('Er holt das Knie zurück', 1, ['knee-cut']), re('Er dreht sich zu dir', 2, ['knee-cut', 'torreando'])] }),
      act('over-under', 'Over-Under Pass', 'Arm drüber, Arm drunter', 'pass', 'press', 'st.base', 1.2,
        'Ein Arm unter sein Bein, einer über das andere. Die Schulter drückt auf den Bauch, dann läufst du mit Druck herum.', {
          via: 'over-under~', circle: true, counters: [re('Er schiebt deinen Kopf weg', 1, ['torreando', 'leg-drag']), re('Er hebt die Hüfte', 3, ['knee-cut'])],
        }),
      vary(kneeCut, { counters: [re('Er stellt das Knie dazwischen', 1, ['leg-drag', 'torreando']), re('Er rahmt deine Schulter weg', 2, ['torreando'])] }),
    ],
  },
  {
    id: 'og.kneecut', position: 'Open Guard oben', name: 'Knee Cut', role: 'top', zone: 'guard-top', pose: 'knee-cut~', movement: 'ground',
    actions: [
      act('crossface-underhook', 'Crossface', 'Kopf drehen + Underhook', 'grip', 'hook', 'og.kneecut2', 0.6,
        'Ein Arm hinter seinen Kopf, der andere unter die Achsel. Er liegt flach und kann sich nicht mehr zu dir drehen.', { counters: [re('Er kämpft um den Underhook', 1, ['slide-through', 'leg-drag-cut', 'long-step'])] }),
      vary(slideThrough, { counters: [re('Er holt den Underhook', 1, ['crossface-underhook', 'leg-drag-cut']), re('Er schließt die Half Guard', 2, ['crossface-half', 'underhook-half'], 'ht.shield')] }),
      vary(legDrag, { id: 'leg-drag-cut', counters: [re('Er holt das Knie zurück', 1, ['crossface-underhook', 'long-step'])] }),
      vary(longStep, { counters: [re('Er dreht mit der Hüfte mit', 2, ['crossface-underhook', 'leg-drag-cut'])] }),
    ],
  },
  {
    id: 'og.kneecut2', position: 'Open Guard oben', name: 'Knee Cut gesichert', role: 'top', zone: 'guard-top', pose: 'knee-cut-locked~', movement: 'ground',
    actions: [
      vary(slideThrough, { counters: [re('Er fängt deinen Fuß', 1, ['step-to-mount']), re('Er hält das Knie fest', 3, ['step-to-mount'])] }),
      act('step-to-mount', 'Step Over', 'Direkt in die Mount', 'pass', 'up', 'mt.low', 0.9,
        'Hält er deinen Fuß, steigst du mit dem anderen Bein über und setzt dich auf ihn.', { counters: [re('Er blockt mit dem Knie', 2, ['slide-through'])] }),
    ],
  },
  {
    id: 'og.legdrag', position: 'Open Guard oben', name: 'Leg Drag', role: 'top', zone: 'guard-top', pose: 'leg-drag~', movement: 'ground',
    actions: [
      act('hip-pressure-drag', 'Hip Pressure', 'Hüfte auf sein Bein', 'pass', 'press', 'st.base', 0.8,
        'Deine Hüfte drückt sein Bein auf die Matte, die Brust kommt auf seine Schulter. Dann rückst du in die Side Control.', { circle: true, counters: [re('Er dreht dir den Rücken zu', 1, ['seatbelt-drag']), re('Er rahmt gegen die Schulter', 2, ['seatbelt-drag'])] }),
      act('seatbelt-drag', 'Seatbelt', 'Rücken nehmen', 'control', 'around', 'bt.belt', 1,
        'Dreht er sich weg, greifst du über Schulter und unter Achsel und gehst auf den Rücken.', { circle: true, counters: [re('Er dreht sich zurück', 2, ['hip-pressure-drag'])] }),
    ],
  },
]

const crossface = act('crossface-half', 'Crossface', 'Schulter an sein Kinn', 'grip', 'press', 'ht.cross', 0.6,
  'Dein Arm geht unter seinen Kopf, die Schulter dreht sein Gesicht weg. Wohin der Kopf zeigt, kann der Körper nicht ausweichen.', {
    counters: [re('Er schiebt das Knie dazwischen', 1, ['underhook-half', 'knee-cut-half']), re('Er holt den Underhook', 2, ['whizzer', 'flatten'], 'ht.cross', ['his-underhook'])],
  })
const flatten = act('flatten', 'Flatten', 'Flach auf den Rücken', 'control', 'press', 'ht.flat', 0.7,
  'Brust auf Brust, Hüfte tief, Gewicht nach vorne. Liegt er flach, kann er weder framen noch hochkommen.', { counters: [re('Er holt den Underhook', 1, ['whizzer', 'knee-cut-half'], undefined, ['his-underhook'])] })
const kneeCutHalf = act('knee-cut-half', 'Knee Cut', 'Knie durchschneiden', 'pass', 'knee', 'st.base', 1,
  'Dein gefangenes Knie schneidet über seinen unteren Oberschenkel zur Matte. Kopf tief, Underhook halten.', {
    via: 'knee-cut-locked~', circle: true, needs: ['crossface-half', 'underhook-half', 'flatten', 'whizzer'],
    counters: [re('Er blockt mit dem Knee Shield', 1, ['crossface-half', 'underhook-half', 'flatten']), re('Er klemmt dein Bein fester', 2, ['underhook-half', 'flatten'])],
  })
const kneeShield = act('knee-shield', 'Knee Shield', 'Schienbein vor die Brust', 'escape', 'shield', 'hb.shield', 0.6,
  'Dein oberes Knie kommt zwischen euch, das Schienbein drückt gegen seinen Oberkörper. Du liegst auf der Seite und hast Abstand.')
const shrimpHalf = act('shrimp-half', 'Shrimp', 'Hüfte wegschieben', 'escape', 'hip', 'hb.frame', 0.65,
  'Fuß aufstellen, über die Schulter drehen und die Hüfte nach hinten wegschieben. Das ist die wichtigste Bewegung von unten.', { counters: [re('Er folgt mit der Hüfte', 1, ['frame-half'])] })
const frameHalf = act('frame-half', 'Frame', 'Unterarm an seinen Hals', 'escape', 'frame', 'hb.frame', 0.5,
  'Dein Unterarm liegt quer an seinem Hals, die andere Hand an der Hüfte. Knochen tragen sein Gewicht, nicht deine Muskeln.', { counters: [re('Er drückt den Crossface tiefer', 2, ['shrimp-half', 'elbows-in-half'])] })
const oldSchool = act('old-school', 'Old School Sweep', 'Fuß greifen, reindrücken', 'sweep', 'sweepLeg', 'ht.cross', 1.1,
  'Mit dem Underhook greifst du seinen Fuß, die andere Hand blockt das Knie. Dann drückst du ihn über die Seite um.', {
    via: 'sweep-mid', needs: ['underhook-shield', 'come-up', 'come-up-butterfly'], counters: [re('Er verlagert das Gewicht zurück', 1, ['come-up', 'back-take-dog', 'single-leg-dog']), re('Er zieht den Fuß weg', 2, ['come-up', 'back-take-dog'])],
  })

export const halfStates: StateDef[] = [
  {
    id: 'ht.shield', position: 'Half Guard oben', name: 'Er hat Knee Shield', role: 'top', zone: 'half-top', pose: 'half-shield~', movement: 'ground',
    actions: [
      vary(crossface, { counters: [re('Er hält das Knie dagegen', 1, ['underhook-half']), re('Er blockt deinen Bizeps', 2, ['underhook-half', 'knee-cut-half'])] }),
      act('underhook-half', 'Win the Underhook', 'Arm unter seine Achsel', 'grip', 'hook', 'ht.cross', 0.6,
        'Der Arm auf der Seite des gefangenen Beins geht unter seine Achsel. Wer hier den Underhook hat, bestimmt die Half Guard.', { counters: [re('Er klemmt den Ellbogen an', 1, ['crossface-half']), re('Er kämpft um den Underhook', 2, ['crossface-half', 'knee-cut-half'])] }),
      vary(kneeCutHalf, { counters: [re('Er blockt mit dem Knee Shield', 1, ['crossface-half', 'underhook-half'])] }),
    ],
  },
  {
    id: 'ht.cross', position: 'Half Guard oben', name: 'Crossface + Underhook', role: 'top', zone: 'half-top', pose: 'half-cross~', movement: 'ground',
    actions: [
      flatten,
      act('whizzer', 'Whizzer', 'Über seinen Underhook', 'grip', 'hook', 'ht.cross', 0.5,
        'Er hat den Underhook geholt. Dein Arm geht eng über seinen Arm und drückt seine Schulter zurück auf die Matte.', { when: 'his-underhook' }),
      vary(kneeCutHalf, { counters: [re('Er klemmt dein Bein fester', 2, ['flatten'])] }),
    ],
  },
  {
    id: 'ht.flat', position: 'Half Guard oben', name: 'Er liegt flach', role: 'top', zone: 'half-top', pose: 'half-flat~', movement: 'ground',
    actions: [
      act('free-knee', 'Free the Knee', 'Hip Switch, Knie raus', 'pass', 'knee', 'st.base', 1,
        'Du drehst die Hüfte, drückst mit dem freien Fuß sein Knie weg und ziehst dein Knie raus.', { via: 'half-stepped~', circle: true, needs: ['flatten'], counters: [re('Er klammert den Fuß', 1, ['step-over-half', 'darce-half']), re('Er dreht sich auf die Seite', 2, ['darce-half', 'step-over-half'])] }),
      act('step-over-half', 'Step Over', 'Bein rüber in die Mount', 'pass', 'up', 'mt.low', 1,
        'Er hält unten den Fuß, also ziehst du das Knie hoch und steigst mit dem Bein über in die Mount.', { via: 'half-stepped~', counters: [re('Er blockt mit dem Ellbogen', 1, ['free-knee', 'kimura-half'])] }),
      act('darce-half', 'Darce Choke', 'Arm durch Achsel + Hals', 'submission', 'choke', 'ht.flat', 1,
        'Er hat sich auf die Seite gedreht. Dein Arm geht unter seiner Achsel am Hals vorbei und schließt mit deinem anderen Bizeps.', { tap: 'half-darce~', needs: ['flatten', 'whizzer'], counters: [re('Er legt sich flach', 1, ['free-knee', 'step-over-half'])] }),
      act('kimura-half', 'Kimura', 'Doppelgriff, hochdrehen', 'submission', 'twist', 'ht.flat', 1,
        'Doppelgriff am entfernten Arm, Ellbogen eng, dann die Hand Richtung Rücken drehen.', { tap: 'half-kimura~', needs: ['flatten'], counters: [re('Er greift seinen Gürtel', 1, ['free-knee', 'step-over-half']), re('Er versteckt den Arm', 2, ['darce-half', 'free-knee'])] }),
    ],
  },
  // ---------------------------------------------------------------- Half Guard unten
  {
    id: 'hb.flat', position: 'Half Guard unten', name: 'Flach, er hat Crossface', role: 'bottom', zone: 'half', pose: 'half-flat', movement: 'ground',
    actions: [
      frameHalf,
      shrimpHalf,
      act('elbows-in-half', 'Elbows In', 'Ellbogen an die Rippen', 'escape', 'elbows', 'hb.safe', 0.4,
        'Ellbogen eng an den Körper. So kann er deine Arme nicht isolieren und du sammelst dich für den nächsten Schritt.'),
    ],
  },
  {
    id: 'hb.safe', position: 'Half Guard unten', name: 'Flach, geschützt', role: 'bottom', zone: 'half', pose: 'half-protected', movement: 'ground',
    actions: [vary(frameHalf, { counters: [re('Er drückt den Crossface tiefer', 2, ['shrimp-half'])] }), vary(shrimpHalf, { counters: [re('Er folgt mit der Hüfte', 2, ['frame-half'])] })],
  },
  {
    id: 'hb.frame', position: 'Half Guard unten', name: 'Frame steht', role: 'bottom', zone: 'half', pose: 'half-frame', movement: 'ground',
    actions: [
      kneeShield,
      act('reguard-half', 'Re-guard', 'Knie rein, schließen', 'escape', 'guard', 'cgb.upright', 0.9,
        'Noch ein Shrimp, das untere Knie kommt zwischen euch durch und die Beine schließen sich hinter ihm.', { counters: [re('Er hält dein Knie unten', 1, ['knee-shield'])] }),
    ],
  },
  {
    id: 'hb.shield', position: 'Half Guard unten', name: 'Knee Shield', role: 'bottom', zone: 'half', pose: 'half-shield', movement: 'ground',
    actions: [
      act('underhook-shield', 'Underhook', 'Arm unter seine Achsel', 'grip', 'hook', 'hb.under', 0.6,
        'Dein oberer Arm geht unter seine Achsel auf den Rücken. Bleib auf der Seite, nicht auf dem Rücken.', { counters: [re('Er klemmt den Arm ein', 1, ['reguard-butterfly', 'kimura-grip'], undefined, ['hand-posted']), re('Er stützt die Hand ab', 2, ['kimura-grip'], undefined, ['hand-posted'])] }),
      act('kimura-grip', 'Kimura Grip', 'Doppelgriff am Handgel.', 'grip', 'lock', 'cgb.kimura', 0.7,
        'Er stützt die Hand auf die Matte. Du greifst das Handgelenk, der andere Arm geht über seinen Oberarm und du greifst dein eigenes Handgelenk.', { when: 'hand-posted' }),
      act('reguard-butterfly', 'Butterfly Guard', 'Aufsetzen, Haken rein', 'escape', 'guard', 'bf.base', 0.8,
        'Du setzt dich auf, nutzt den Abstand vom Knee Shield und stellst beide Füße als Haken innen rein.', { counters: [re('Er drückt dich zurück', 1, ['underhook-shield'])] }),
      act('reguard-shield', 'Re-guard', 'Guard wieder schließen', 'escape', 'guard', 'cgb.upright', 0.9, 'Du schiebst dich mit dem Schild weg, bringst das untere Bein frei und schließt die Guard.', { counters: [re('Er hält dein Bein fest', 1, ['underhook-shield', 'reguard-butterfly'])] }),
    ],
  },
  {
    id: 'hb.under', position: 'Half Guard unten', name: 'Underhook', role: 'bottom', zone: 'half', pose: 'half-under', movement: 'ground',
    actions: [
      act('come-up', 'Come Up on Elbow', 'Auf den Ellbogen hoch', 'sweep', 'up', 'dog.base', 0.8,
        'Erst auf den Ellbogen, dann auf die Hand, dann auf die Knie. Der Underhook zieht dich dabei an ihn ran.', { circle: true, counters: [re('Er drückt mit dem Whizzer', 1, ['old-school']), re('Er legt sich schwer auf dich', 2, ['old-school'])] }),
      vary(oldSchool, { counters: [re('Er verlagert das Gewicht zurück', 1, ['come-up'])] }),
    ],
  },
  {
    id: 'dog.base', position: 'Dogfight', name: 'Beide auf den Knien', role: 'bottom', zone: 'half', pose: 'dogfight', movement: 'ground',
    actions: [
      act('back-take-dog', 'Back Take', 'Hinter ihn klettern', 'control', 'around', 'bt.belt', 1,
        'Dein Arm ist schon um seine Hüfte. Du löst seinen Whizzer, gehst hinter ihn und setzt den Seatbelt.', { circle: true, counters: [re('Er drückt dich mit dem Whizzer', 1, ['old-school', 'single-leg-dog']), re('Er dreht sich zu dir', 2, ['single-leg-dog'])] }),
      act('single-leg-dog', 'Single Leg', 'Aufstehen mit dem Bein', 'takedown', 'leg', 'stand.single-leg', 0.9,
        'Du greifst sein vorderes Bein mit beiden Händen und stehst mit ihm zusammen auf.', { circle: true, counters: [re('Er legt sich auf dich', 2, ['back-take-dog', 'old-school'])] }),
      vary(oldSchool, { counters: [re('Er stützt das Bein raus', 1, ['back-take-dog']), re('Er zieht den Fuß weg', 2, ['back-take-dog', 'single-leg-dog'])] }),
    ],
  },
]
