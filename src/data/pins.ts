import { act, re, vary } from './kit.ts'
import type { StateDef } from './types.ts'

/* Side Control, Knee on Belly, Mount, Rücken, Turtle, Front Headlock und Escape aus Ashi Garami */

const toMount = act('mount', 'Mount', 'Knie über den Bauch', 'control', 'up', 'mt.low', 0.9,
  'Dein Knie rutscht über seinen Bauch bis zur Matte auf der anderen Seite. Du sitzt auf ihm.', {
    counters: [re('Er stellt das Knie hoch', 1, ['americana', 'north-south', 'back-to-side', 'arm-triangle-kesa']), re('Er fängt dein Bein', 3, ['flatten', 'knee-cut-half'], 'ht.cross')],
  })
const backToSide = act('back-to-side', 'Side Control', 'Zurück an die Seite', 'setup', 'down', 'st.base', 0.7, 'Du gehst kontrolliert zurück in die Side Control, Brust auf Brust.')
const americana = act('americana', 'Americana', 'Arm flach, anheben', 'submission', 'twist', 'st.control', 1,
  'Sein Handgelenk liegt auf der Matte, der Ellbogen im rechten Winkel. Du ziehst die Hand Richtung Hüfte und hebst den Ellbogen.', {
    tap: 'americana-tap~', needs: ['crossface-side', 'hip-pressure', 'grapevine', 'hands-up', 'kesa-switch'],
    counters: [re('Er streckt den Arm', 1, ['kimura-side', 'mount', 'arm-triangle']), re('Er zieht den Ellbogen an', 2, ['mount', 'north-south', 'climb'])],
  })

export const sideStates: StateDef[] = [
  {
    id: 'st.base', position: 'Side Control oben', name: 'Basis', role: 'top', zone: 'side-top', pose: 'side~', movement: 'ground',
    actions: [
      act('crossface-side', 'Crossface', 'Plus weiter Underhook', 'grip', 'press', 'st.control', 0.55,
        'Ein Arm unter den Kopf, der andere unter die entfernte Achsel. So kann er sich nicht zu dir drehen.', { counters: [re('Er stellt Frames auf', 1, ['knee-on-belly', 'kesa-switch'])] }),
      act('hip-pressure', 'Hip Pressure', 'Hüfte tief, schwer sein', 'control', 'press', 'st.control', 0.55,
        'Beine strecken, Hüfte auf die Matte, Gewicht auf seine Brust. Er bekommt keinen Platz zum Shrimpen.', { counters: [re('Er schiebt die Hüfte weg', 1, ['knee-on-belly', 'crossface-side'])] }),
      act('kesa-switch', 'Kesa Switch', 'Hüfte drehen, hinsetzen', 'control', 'twist', 'st.kesa', 0.7,
        'Du drehst die Hüfte Richtung Kopf und setzt dich neben ihn, ein Arm um den Kopf, der andere hält seinen Arm.', { circle: true }),
      act('knee-on-belly', 'Knee on Belly', 'Knie auf den Bauch', 'control', 'knee', 'st.kob', 0.7,
        'Du springst hoch und setzt das Schienbein quer auf seinen Bauch, das andere Bein steht weit raus.', { counters: [re('Er dreht sich zu dir', 2, ['crossface-side', 'hip-pressure'])] }),
    ],
  },
  {
    id: 'st.control', position: 'Side Control oben', name: 'Kontrolliert', role: 'top', zone: 'side-top', pose: 'side-control~', movement: 'ground',
    actions: [
      vary(americana, { counters: [re('Er streckt den Arm', 1, ['kimura-side', 'mount']), re('Er zieht den Ellbogen an', 2, ['mount', 'north-south'])] }),
      act('kimura-side', 'Kimura', 'Arm nach hinten drehen', 'submission', 'twist', 'st.control', 1,
        'Seine Hand zeigt zur Hüfte. Doppelgriff, Ellbogen von der Matte heben und die Hand hinter den Rücken drehen.', {
          tap: 'kimura-side-tap~', needs: ['crossface-side', 'hip-pressure'], counters: [re('Er greift seine Hose', 1, ['americana', 'mount']), re('Er dreht sich auf die Seite', 2, ['north-south', 'mount'])],
        }),
      vary(toMount, { counters: [re('Er stellt das Knie hoch', 1, ['americana', 'north-south']), re('Er fängt dein Bein', 3, ['flatten', 'knee-cut-half'], 'ht.cross')] }),
      act('north-south', 'North-South', 'Um den Kopf laufen', 'control', 'around', 'st.ns', 1,
        'Du läufst mit der Brust auf ihm um seinen Kopf herum, bis ihr entgegengesetzt liegt.', { circle: true }),
    ],
  },
  {
    id: 'st.kesa', position: 'Side Control oben', name: 'Kesa Gatame', role: 'top', zone: 'side-top', pose: 'kesa~', movement: 'ground',
    actions: [
      act('arm-triangle-kesa', 'Arm Triangle', 'Arm über seinen Hals', 'submission', 'choke', 'st.kesa', 1.1,
        'Sein Arm kommt über sein Gesicht, dein Kopf drückt dagegen, die Arme schließen um Kopf und Arm.', { tap: 'side-arm-triangle~', circle: true, needs: ['kesa-switch'], counters: [re('Er zieht den Ellbogen zurück', 1, ['mount', 'back-to-side'])] }),
      vary(toMount, { circle: true, counters: [re('Er stellt das Knie hoch', 1, ['arm-triangle-kesa', 'back-to-side'])] }),
      vary(backToSide, { circle: true }),
    ],
  },
  {
    id: 'st.ns', position: 'Side Control oben', name: 'North-South', role: 'top', zone: 'side-top', pose: 'north-south~', movement: 'ground',
    actions: [
      act('kimura-ns', 'Kimura', 'Arm aus North-South', 'submission', 'twist', 'st.ns', 1,
        'Du sitzt über seinem Kopf, hältst den Arm mit dem Doppelgriff eng an der Brust und drehst ihn hinter seinen Rücken.', { tap: 'ns-kimura~', counters: [re('Er greift seine Hose', 1, ['ns-to-side', 'armbar-ns']), re('Er dreht sich weg', 2, ['armbar-ns'])] }),
      act('armbar-ns', 'Armbar', 'Bein über den Kopf', 'submission', 'armbar', 'st.ns', 1.2,
        'Aus dem Kimura-Griff steigst du über seinen Kopf und setzt dich für den Armhebel zurück.', { via: 'armbar~', tap: 'armbar-tap~', circle: true, needs: ['kimura-ns', 'north-south'], counters: [re('Er verschränkt die Arme', 1, ['kimura-ns', 'ns-to-side'])] }),
      act('ns-to-side', 'Side Control', 'Weiter zur Seite', 'control', 'around', 'st.control', 0.9, 'Du läufst weiter um ihn herum und kommst wieder in die Side Control.', { circle: true }),
    ],
  },
  {
    id: 'st.kob', position: 'Knee on Belly', name: 'Knie auf dem Bauch', role: 'top', zone: 'kob', pose: 'kob~', movement: 'ground',
    actions: [
      act('far-armbar', 'Far-Side Armbar', 'Er drückt dein Knie', 'submission', 'armbar', 'st.kob', 1.2,
        'Er streckt den entfernten Arm gegen dein Knie. Du fängst ihn, steigst über den Kopf und lässt dich zurückfallen.', { tap: 'armbar-far~', circle: true, when: 'pushes-knee', counters: [re('Er zieht den Arm zurück', 3, ['mount', 'back-to-side'])] }),
      act('baseball-choke', 'Baseball Bat Choke', 'Beide Hände am Kragen', 'submission', 'choke', 'st.kob', 1.1,
        'Die Hände liegen am Kragen wie an einem Baseballschläger, eine mit Daumen, eine mit Fingern innen. Dann drehst du dich Richtung Kopf.', {
          mode: 'gi', tap: 'baseball~', counters: [re('Er blockt deine Ellbogen', 1, ['mount', 'far-armbar'], undefined, ['pushes-knee']), re('Er drückt dein Knie', 2, ['far-armbar'], undefined, ['pushes-knee'])],
        }),
      vary(toMount, { counters: [re('Er drückt dein Knie', 1, ['far-armbar'], undefined, ['pushes-knee']), re('Er dreht sich weg', 2, ['back-to-side'])] }),
      backToSide,
    ],
  },
  // ---------------------------------------------------------------- Side Control unten
  {
    id: 'sb.flat', position: 'Side Control unten', name: 'Flach', role: 'bottom', zone: 'side', pose: 'side', movement: 'ground',
    actions: [
      act('frames', 'Frames', 'Arm an Hals und Hüfte', 'escape', 'frame', 'sb.frames', 0.55,
        'Ein Unterarm an seinen Hals, die andere Hand an die Hüfte. Damit hältst du Abstand, ohne zu drücken.', { counters: [re('Er macht sich schwer', 1, ['bridge-side', 'elbows-in-side'])] }),
      act('elbows-in-side', 'Elbows In', 'Arme schützen', 'escape', 'elbows', 'sb.safe', 0.4, 'Ellbogen eng an die Rippen. So verhinderst du Armhebel und kommst danach leichter zu den Frames.'),
      act('bridge-side', 'Bridge', 'Hüfte explosiv hoch', 'escape', 'bridge', 'sb.space', 0.65,
        'Füße nah ans Gesäß, Hüfte hoch und über die Schulter. Beim Runterkommen entsteht Platz.', { counters: [re('Er verlagert das Gewicht', 1, ['frames'])] }),
    ],
  },
  {
    id: 'sb.safe', position: 'Side Control unten', name: 'Flach, geschützt', role: 'bottom', zone: 'side', pose: 'side-protected', movement: 'ground',
    actions: [
      act('frames', 'Frames', 'Arm an Hals und Hüfte', 'escape', 'frame', 'sb.frames', 0.5, 'Aus den engen Ellbogen schiebst du die Unterarme an Hals und Hüfte.', { counters: [re('Er macht sich schwer', 2, ['bridge-side'])] }),
      act('bridge-side', 'Bridge', 'Hüfte explosiv hoch', 'escape', 'bridge', 'sb.space', 0.65, 'Hüfte hoch und über die Schulter, beim Runterkommen entsteht Platz.', { counters: [re('Er verlagert das Gewicht', 2, ['frames'])] }),
    ],
  },
  ...(['frames', 'space'] as const).map((k): StateDef => ({
    id: `sb.${k}`, position: 'Side Control unten', name: k === 'frames' ? 'Frames stehen' : 'Platz geschaffen', role: 'bottom', zone: 'side', pose: `side-${k}`, movement: 'ground',
    actions: [
      act('knee-in', 'Shrimp + Knee In', 'Knie dazwischen', 'escape', 'hip', 'hb.shield', 0.8,
        'Hüfte raus und das nahe Knie zwischen euch schieben. Du landest in der Half Guard mit Knee Shield.', { counters: [re('Er blockt dein Knie', 1, ['underhook-knees', 'turtle-up'])] }),
      act('reguard-side', 'Re-guard', 'Zurück in die Guard', 'escape', 'guard', 'cgb.upright', 1,
        'Zwei Shrimps, das Knie kommt ganz durch und du schließt die Beine hinter ihm.', { needs: ['bridge-side', 'knee-in', 'frames'], counters: [re('Er folgt deiner Hüfte', 1, ['knee-in', 'turtle-up']), re('Er hält dein Bein fest', 2, ['underhook-knees'])] }),
      act('underhook-knees', 'Underhook', 'Auf die Knie, ans Bein', 'escape', 'hook', 'stand.single-leg', 1,
        'Der nahe Arm geht unter seine Achsel, du drehst dich auf die Knie und greifst sein Bein.', { circle: true, counters: [re('Er nimmt den Arm mit dem Whizzer', 2, ['turtle-up', 'knee-in'])] }),
      act('turtle-up', 'Turtle Up', 'Auf die Knie drehen', 'escape', 'roll', 'tb.base', 0.8, 'Du drehst dich von ihm weg auf die Knie, Ellbogen an die Knie, Kinn runter.', { circle: true }),
    ],
  })),
]

const armTriangle = act('arm-triangle', 'Arm Triangle', 'Sein Arm über den Hals', 'submission', 'choke', 'mt.stable', 1.1,
  'Sein Arm liegt über seinem Hals, dein Kopf drückt von außen dagegen. Arme schließen, dann langsam zur Seite absteigen.', {
    tap: 'mount-arm-triangle~', needs: ['hands-up', 'grapevine', 'climb'], counters: [re('Er nimmt die Hand ans Ohr', 1, ['americana-mount', 'climb', 's-mount']), re('Er zieht den Ellbogen zurück', 2, ['climb', 'americana-mount', 's-mount'])],
  })
const crossMount = act('cross-choke-mount', 'Cross Collar Choke', 'Beide Hände im Kragen', 'submission', 'choke', 'mt.stable', 1.1,
  'Die erste Hand geht tief in den Kragen, die zweite darunter. Dann Kopf zur Matte und Ellbogen nach außen.', {
    mode: 'gi', tap: 'mount-choke~', needs: ['grapevine', 'hands-up', 'climb'], counters: [re('Er blockt die zweite Hand', 1, ['americana-mount', 's-mount', 'climb']), re('Er versucht die Brücke', 2, ['climb', 's-mount', 'arm-triangle'])],
  })
const shrimpMount = act('elbow-knee', 'Elbow-Knee Escape', 'Shrimp, Knie rausziehen', 'escape', 'hip', 'hb.shield', 0.9,
  'Auf die Seite drehen, Hüfte wegschieben und das Knie unter seinem Bein durchziehen. Ellbogen und Knie treffen sich.', {
    needs: ['elbows-in-mount'], counters: [re('Er klemmt die Knie zusammen', 1, ['trap', 'elbows-in-mount']), re('Er zieht seinen Fuß nach', 2, ['trap'])],
  })
const trap = act('trap', 'Trap Arm + Foot', 'Arm und Fuß fangen', 'escape', 'lock', 'mb.upa', 0.6,
  'Du klemmst seinen Arm an deine Brust und stellst deinen Fuß außen über seinen. Auf dieser Seite kann er sich nicht abstützen.', { counters: [re('Er zieht die Hand weg', 1, ['elbow-knee', 'elbows-in-mount'])] })

export const mountStates: StateDef[] = [
  {
    id: 'mt.low', position: 'Mount oben', name: 'Low Mount', role: 'top', zone: 'mount-top', pose: 'mount-low~', movement: 'ground',
    actions: [
      act('grapevine', 'Grapevine', 'Beine einhaken', 'control', 'hook', 'mt.stable', 0.6, 'Deine Füße haken seine Beine von innen ein und die Hüfte geht tief. Die Brücke bringt ihm jetzt nichts mehr.'),
      act('hands-up', 'Pin the Wrists', 'Ellbogen hochschieben', 'control', 'up', 'mt.stable', 0.6,
        'Du drückst seine Handgelenke über den Kopf und kriechst nach. Ohne Ellbogen am Körper kann er nicht flüchten.', { counters: [re('Er hält die Ellbogen eng', 1, ['grapevine', 'gift-wrap'])] }),
      act('gift-wrap', 'Gift Wrap', 'Arm um seinen Kopf', 'control', 'twist', 'bt.belt', 1.1,
        'Du ziehst seinen Arm quer um seinen eigenen Hals und hältst ihn von hinten fest. Er dreht sich und du nimmst den Rücken.', { circle: true, needs: ['hands-up', 'grapevine'], counters: [re('Er zieht den Arm zurück', 1, ['hands-up', 'grapevine'])] }),
      act('ezekiel', 'Ezekiel Choke', 'Faust aus dem Ärmel', 'submission', 'choke', 'mt.low', 1.1,
        'Ein Arm liegt unter seinem Kopf und greift in den eigenen Ärmel, die andere Hand schneidet vor den Hals.', { mode: 'gi', tap: 'ezekiel~', counters: [re('Er schiebt deine Hand weg', 1, ['hands-up', 'grapevine']), re('Er stellt den Unterarm davor', 2, ['gift-wrap', 'hands-up'])] }),
    ],
  },
  {
    id: 'mt.stable', position: 'Mount oben', name: 'Stabil', role: 'top', zone: 'mount-top', pose: 'mount-stable~', movement: 'ground',
    actions: [
      act('climb', 'Climb', 'Hoch in die High Mount', 'control', 'up', 'mt.high', 0.65, 'Knie für Knie kletterst du hoch bis unter seine Achseln. Die Arme sind dann vom Körper getrennt.', { counters: [re('Er rahmt gegen die Hüfte', 2, ['americana-mount', 'arm-triangle'])] }),
      vary(americana, { id: 'americana-mount', to: 'mt.stable', tap: 'mount-americana-tap~', needs: ['hands-up', 'grapevine'], counters: [re('Er streckt den Arm', 1, ['arm-triangle', 'climb']), re('Er zieht den Ellbogen an', 2, ['climb', 'arm-triangle'])] }),
      vary(armTriangle, { counters: [re('Er nimmt die Hand ans Ohr', 1, ['americana-mount', 'climb']), re('Er zieht den Ellbogen zurück', 2, ['climb'])] }),
      vary(crossMount, { counters: [re('Er blockt die zweite Hand', 1, ['americana-mount', 'climb']), re('Er versucht die Brücke', 2, ['climb', 'arm-triangle'])] }),
    ],
  },
  {
    id: 'mt.high', position: 'Mount oben', name: 'High Mount', role: 'top', zone: 'mount-top', pose: 'mount-high~', movement: 'ground',
    actions: [
      act('s-mount', 'S-Mount', 'Bein neben seinen Kopf', 'control', 'leg', 'mt.s', 0.8,
        'Ein Knie geht neben seinen Kopf, das andere Schienbein unter die Achsel. Sein Arm ist gefangen.', { circle: true, counters: [re('Er dreht sich auf die Seite', 1, ['technical-mount'], undefined, ['turned']), re('Er versteckt den Ellbogen', 2, ['arm-triangle-high', 'technical-mount'], undefined, ['turned'])] }),
      act('technical-mount', 'Technical Mount', 'Er dreht sich, Rücken', 'control', 'around', 'bt.belt', 1,
        'Er hat sich auf die Seite gedreht. Ein Knie hinter seinen Kopf, ein Fuß vor den Bauch, dann auf den Rücken.', { circle: true, when: 'turned' }),
      vary(armTriangle, { id: 'arm-triangle-high', to: 'mt.high', counters: [re('Er zieht den Ellbogen zurück', 1, ['s-mount'])] }),
      vary(crossMount, { id: 'cross-choke-high', to: 'mt.high', counters: [re('Er blockt die zweite Hand', 1, ['s-mount']), re('Er dreht sich weg', 2, ['technical-mount'], undefined, ['turned'])] }),
    ],
  },
  {
    id: 'mt.s', position: 'Mount oben', name: 'S-Mount', role: 'top', zone: 'mount-top', pose: 's-mount~', movement: 'ground',
    actions: [
      act('armbar-mount', 'Armbar', 'Über den Kopf, zurück', 'submission', 'armbar', 'mt.s', 1.1,
        'Bein über den Kopf, langsam zurücklehnen, Knie zusammen, sein Daumen zeigt nach oben. Dann die Hüfte heben.', { via: 'armbar~', tap: 'armbar-tap~', circle: true, needs: ['s-mount'], counters: [re('Er verschränkt die Hände', 1, ['break-grip', 'back-to-high']), re('Er dreht den Ellbogen raus', 3, ['back-to-high'])] }),
      act('break-grip', 'Break the Grip', 'Seine Hände lösen', 'setup', 'release', 'mt.s', 0.6, 'Du lehnst dich mit geradem Rücken zurück und ziehst am Unterarm, bis sein Griff aufgeht.'),
      act('back-to-high', 'High Mount', 'Zurück auf die Brust', 'control', 'down', 'mt.high', 0.7, 'Du setzt das Knie zurück auf die Matte und sitzt wieder stabil in der High Mount.', { circle: true }),
    ],
  },
  // ---------------------------------------------------------------- Mount unten
  {
    id: 'mb.flat', position: 'Mount unten', name: 'Er sitzt auf dir', role: 'bottom', zone: 'mount', pose: 'mount-low', movement: 'ground',
    actions: [
      act('elbows-in-mount', 'Elbows In', 'Plus Frames an der Hüfte', 'escape', 'elbows', 'mb.safe', 0.5, 'Ellbogen an die Rippen, die Unterarme gegen seine Hüfte. So kann er nicht hochklettern.'),
      vary(trap, { counters: [re('Er zieht die Hand weg', 1, ['elbow-knee'])] }),
      vary(shrimpMount, { counters: [re('Er klemmt die Knie zusammen', 1, ['trap', 'elbows-in-mount'])] }),
    ],
  },
  {
    id: 'mb.safe', position: 'Mount unten', name: 'Geschützt', role: 'bottom', zone: 'mount', pose: 'mount-frames', movement: 'ground',
    actions: [vary(shrimpMount, { counters: [re('Er klemmt die Knie zusammen', 1, ['trap'])] }), vary(trap, { counters: [re('Er zieht die Hand weg', 2, ['elbow-knee'])] })],
  },
  {
    id: 'mb.upa', position: 'Mount unten', name: 'Bereit zum Upa', role: 'bottom', zone: 'mount', pose: 'upa-ready', movement: 'ground',
    actions: [
      act('upa', 'Upa', 'Brücke über die Schulter', 'escape', 'bridge', 'cgt.inside', 1.1,
        'Hüfte explosiv hoch und schräg über die Schulter auf die gefangene Seite. Du landest oben in seiner Guard.', { via: 'upa-mid', needs: ['trap'], counters: [re('Er stützt den freien Arm ab', 1, ['elbow-knee-upa']), re('Er befreit den Fuß', 2, ['elbow-knee-upa'])] }),
      vary(shrimpMount, { id: 'elbow-knee-upa', needs: undefined, counters: [re('Er verlagert das Gewicht zurück', 2, ['upa'])] }),
    ],
  },
]

const handFight = act('hand-fight', 'Hand Fight', 'Seine Hände lösen', 'grip', 'release', 'bt.choke', 0.65,
  'Du ziehst seine Hände einzeln runter, bis dein Würgearm unter sein Kinn rutscht.', { counters: [re('Er drückt das Kinn runter', 1, ['short-choke', 'bow-arrow', 'flatten-back'], 'bt.choke', ['chin-tuck']), re('Er hält mit beiden Händen', 2, ['armbar-back', 'bow-arrow'], undefined, ['both-hands'])] })
const rnc = act('rnc', 'Rear Naked Choke', 'Hand hinter den Kopf', 'submission', 'choke', 'bt.choke', 1,
  'Ellbogen unter sein Kinn, die Hand an den eigenen Bizeps, die zweite Hand hinter seinen Kopf. Brust raus und zudrücken.', {
    tap: 'rnc', needs: ['hand-fight', 'flatten-back'], counters: [re('Er drückt das Kinn runter', 1, ['short-choke'], undefined, ['chin-tuck']), re('Er zieht an deinem Arm', 2, ['hand-fight-again', 'short-choke'], undefined, ['chin-tuck'])],
  })
const armbarBack = act('armbar-back', 'Armbar', 'Er greift mit 2 Händen', 'submission', 'armbar', 'bt.hooks', 1.2,
  'Er verteidigt mit beiden Händen an einem Arm. Du klemmst den Arm, schwingst das Bein über den Kopf und streckst ihn.', { tap: 'back-armbar', circle: true, when: 'both-hands', counters: [re('Er verschränkt die Hände', 3, ['hand-fight', 'flatten-back'])] })
const bowArrow = act('bow-arrow', 'Bow and Arrow', 'Kragen + Bein ziehen', 'submission', 'pull', 'bt.hooks', 1.1,
  'Tiefer Griff am Kragen, die andere Hand greift sein Bein am Knie. Du spannst ihn wie einen Bogen.', { mode: 'gi', tap: 'bow-arrow', circle: true, counters: [re('Er hält deine Kragenhand', 1, ['hand-fight']), re('Er dreht sich zu dir', 2, ['hand-fight', 'flatten-back'])] })
const flattenBack = act('flatten-back', 'Flatten', 'Flach auf den Bauch', 'control', 'press', 'bt.flat', 1, 'Du rollst mit ihm auf den Bauch und streckst die Hüfte. Seine Arme tragen jetzt euer Gewicht.', { counters: [re('Er bleibt auf der Seite', 1, ['hand-fight', 'hooks-in'])] })

export const backStates: StateDef[] = [
  {
    id: 'bt.belt', position: 'Rücken oben', name: 'Seatbelt', role: 'top', zone: 'back-top', pose: 'back-belt', movement: 'ground',
    actions: [
      act('hooks-in', 'Hooks In', 'Fersen innen einhängen', 'control', 'hook', 'bt.hooks', 0.6, 'Beide Fersen haken innen an seine Oberschenkel. Füße nicht kreuzen, sonst droht dir ein Fußhebel.', { counters: [re('Er blockt deinen Haken', 1, ['body-triangle', 'flatten-back'])] }),
      act('body-triangle', 'Body Triangle', 'Beine um den Bauch', 'control', 'triangle', 'bt.triangle', 0.7, 'Ein Bein liegt quer über seinem Bauch, das andere schließt darüber. Er kommt kaum noch raus.', { counters: [re('Er schiebt dein Bein weg', 1, ['hooks-in'])] }),
      flattenBack,
    ],
  },
  {
    id: 'bt.hooks', position: 'Rücken oben', name: 'Hooks', role: 'top', zone: 'back-top', pose: 'back-hooks', movement: 'ground',
    actions: [
      vary(handFight, { counters: [re('Er drückt das Kinn runter', 1, ['short-choke'], 'bt.choke', ['chin-tuck']), re('Er hält mit beiden Händen', 2, ['armbar-back', 'bow-arrow'], undefined, ['both-hands'])] }),
      bowArrow, armbarBack, vary(flattenBack, { counters: [re('Er bleibt auf der Seite', 1, ['hand-fight'])] }),
    ],
  },
  {
    id: 'bt.triangle', position: 'Rücken oben', name: 'Body Triangle', role: 'top', zone: 'back-top', pose: 'back-triangle', movement: 'ground',
    actions: [
      vary(handFight, { counters: [re('Er drückt das Kinn runter', 1, ['short-choke'], 'bt.choke', ['chin-tuck']), re('Er hält mit beiden Händen', 2, ['armbar-back'], undefined, ['both-hands'])] }),
      vary(armbarBack, { to: 'bt.triangle', counters: [re('Er verschränkt die Hände', 3, ['hand-fight'])] }),
      act('switch-hooks', 'Hooks In', 'Zurück zu den Haken', 'control', 'hook', 'bt.hooks', 0.6, 'Du öffnest das Dreieck und hängst beide Fersen wieder innen ein.'),
    ],
  },
  {
    id: 'bt.choke', position: 'Rücken oben', name: 'Würgearm unterm Kinn', role: 'top', zone: 'back-top', pose: 'back-choke', movement: 'ground',
    actions: [
      rnc,
      act('short-choke', 'Short Choke', 'Hände zusammen, Kinn', 'submission', 'choke', 'bt.choke', 1, 'Das Kinn ist unten, der Arm kommt nicht ganz durch. Du schließt Handfläche auf Handfläche und ziehst eng an dich.', { tap: 'short-choke', when: 'chin-tuck', counters: [re('Er dreht das Kinn zur Seite', 3, ['rnc', 'hand-fight-again'])] }),
      act('hand-fight-again', 'Hand Fight', 'Hand sauber lösen', 'grip', 'release', 'bt.choke', 0.5, 'Du fängst seine obere Hand und drückst sie runter. Danach ist der Weg für den Würger frei.'),
    ],
  },
  {
    id: 'bt.flat', position: 'Rücken oben', name: 'Er liegt flach', role: 'top', zone: 'back-top', pose: 'back-flat', movement: 'ground',
    actions: [
      vary(rnc, { to: 'bt.flat', tap: 'flat-choke', needs: undefined, counters: [re('Er versteckt den Hals', 1, ['roll-to-hooks', 'hip-drive']), re('Er greift deine Hand', 2, ['hip-drive'])] }),
      act('hip-drive', 'Hip Pressure', 'Hüfte nach vorne', 'control', 'press', 'bt.flat', 0.6, 'Hüfte nach vorne drücken, Beine spreizen. Er muss sich mit den Händen abstützen und der Hals wird frei.'),
      act('roll-to-hooks', 'Hooks In', 'Zurück auf die Seite', 'control', 'roll', 'bt.hooks', 1, 'Du rollst mit ihm zurück und hast wieder beide Haken drin.'),
    ],
  },
  // ---------------------------------------------------------------- Rücken unten
  {
    id: 'bb.held', position: 'Rücken unten', name: 'Er hat die Hooks', role: 'bottom', zone: 'back', pose: 'back-hooks~', movement: 'ground',
    actions: [
      act('two-on-one', '2-on-1', 'Beide Hände, ein Arm', 'escape', 'grip', 'bb.safe', 0.5, 'Beide Hände an den Würgearm und runter an deine Brust ziehen. Erst den Hals schützen, dann flüchten.'),
      act('chin-tuck', 'Chin Tuck', 'Kinn runter', 'escape', 'down', 'bb.safe', 0.4, 'Kinn auf die Brust und Schultern hoch. Das kauft Zeit, reicht allein aber nicht.'),
      act('safe-side', 'Shoulders to Mat', 'Zur sicheren Seite', 'escape', 'down', 'bb.side', 0.9,
        'Du fällst zur Seite seines unteren Arms, weg vom Würgearm, und bringst die Schultern auf die Matte.', { needs: ['two-on-one', 'chin-tuck'], counters: [re('Er zieht dich zurück', 1, ['two-on-one'])] }),
    ],
  },
  {
    id: 'bb.safe', position: 'Rücken unten', name: 'Hände sicher', role: 'bottom', zone: 'back', pose: 'back-safe~', movement: 'ground',
    actions: [
      act('safe-side', 'Shoulders to Mat', 'Zur sicheren Seite', 'escape', 'down', 'bb.side', 0.9,
        'Du rutschst mit der Hüfte runter und bringst die Schultern auf die Matte. Dein Rücken gehört wieder dir.', { counters: [re('Er zieht dich zurück', 1, ['hip-slide'])] }),
      act('hip-slide', 'Hip Escape', 'Mit der Hüfte abtauchen', 'escape', 'hip', 'bb.side', 0.8, 'Du schiebst dich mit den Füßen nach unten, bis seine Haken locker werden.'),
    ],
  },
  {
    id: 'bb.side', position: 'Rücken unten', name: 'Schultern auf der Matte', role: 'bottom', zone: 'back', pose: 'back-side~', movement: 'ground',
    actions: [
      act('clear-hook', 'Clear Hook', 'Unteren Haken lösen', 'escape', 'leg', 'bb.free', 0.65, 'Mit der freien Hand schiebst du seinen Fuß über dein Knie. Ein Haken weniger, und die Hüfte kommt raus.'),
      act('turn-in', 'Turn In', 'Zu ihm drehen', 'escape', 'twist', 'ht.shield', 1,
        'Du drehst dich mit den Schultern auf der Matte zu ihm und kommst oben in seine Half Guard.', { circle: true, needs: ['clear-hook'], counters: [re('Er hält mit dem Haken fest', 1, ['clear-hook'])] }),
    ],
  },
  {
    id: 'bb.free', position: 'Rücken unten', name: 'Hook frei', role: 'bottom', zone: 'back', pose: 'back-hook-free~', movement: 'ground',
    actions: [
      act('turn-in', 'Turn In', 'Zu ihm drehen', 'escape', 'twist', 'ht.shield', 1, 'Hüfte raus, zu ihm drehen und oben in die Half Guard kommen.', { circle: true, counters: [re('Er folgt dir auf die Knie', 2, ['reguard-back'])] }),
      act('reguard-back', 'Re-guard', 'Knie rein, schließen', 'escape', 'guard', 'cgb.upright', 1, 'Du drehst dich auf den Rücken, bringst das Knie zwischen euch und schließt die Guard.', { circle: true }),
    ],
  },
]

const singleFromKnees = (id: string) => act(id, 'Single Leg', 'Aufstehen mit dem Bein', 'escape', 'leg', 'stand.single-leg', 1,
  'Du greifst sein nahes Bein, der Kopf geht hoch an seine Rippen und du stehst auf.', { circle: true, counters: [re('Er sprawlt', 1, ['sit-out', 'granby'])] })

export const turtleStates: StateDef[] = [
  {
    id: 'tt.base', position: 'Turtle oben', name: 'Er ist auf den Knien', role: 'top', zone: 'turtle-top', pose: 'turtle', movement: 'ground',
    actions: [
      act('seatbelt-hooks', 'Seatbelt', 'Plus Haken einsetzen', 'control', 'hook', 'bt.hooks', 1.1, 'Über die Schulter und unter der Achsel greifen, dann einen Haken setzen und ihn auf die Seite ziehen.', { via: 'turtle-belt', counters: [re('Er klemmt die Ellbogen ans Knie', 1, ['front-headlock', 'crucifix'])] }),
      act('front-headlock', 'Front Headlock', 'Vor seinen Kopf laufen', 'control', 'around', 'fh.base', 0.9, 'Du läufst nach vorne, die Brust auf seine Schultern, ein Arm geht um Kopf und Kinn.', { circle: true, counters: [re('Er hebt den Kopf', 2, ['seatbelt-hooks'])] }),
      act('clock-choke', 'Clock Choke', 'Kragen, dann herumlaufen', 'submission', 'choke', 'tt.base', 1.2, 'Tief in den Kragen greifen, die Hüfte auf seinen Kopf und wie ein Uhrzeiger herumlaufen.', { mode: 'gi', tap: 'clock', counters: [re('Er hält deine Kragenhand', 1, ['seatbelt-hooks', 'crucifix']), re('Er steht auf', 2, ['seatbelt-hooks'])] }),
      act('crucifix', 'Crucifix', 'Arm mit Beinen fangen', 'control', 'lock', 'tt.crucifix', 1.1, 'Deine Beine fangen seinen nahen Arm, du rollst ihn über die Schulter und kontrollierst den anderen Arm.', { counters: [re('Er zieht den Arm an', 1, ['seatbelt-hooks', 'front-headlock'])] }),
    ],
  },
  {
    id: 'tt.crucifix', position: 'Crucifix', name: 'Beide Arme gefangen', role: 'top', zone: 'turtle-top', pose: 'crucifix', movement: 'ground',
    actions: [
      act('crucifix-choke', 'Choke', 'Ein Arm reicht', 'submission', 'choke', 'tt.crucifix', 1, 'Beide Arme sind gefangen, er kann den Hals nicht schützen. Dein Arm geht unters Kinn und die Hände schließen.', { tap: 'crucifix-choke', needs: ['crucifix'], counters: [re('Er versteckt das Kinn', 2, ['crucifix-back'])] }),
      act('crucifix-back', 'Back Take', 'Weiter auf den Rücken', 'control', 'around', 'bt.belt', 1, 'Du lässt den Arm los, nimmst den Seatbelt und kommst auf den Rücken.', { circle: true }),
    ],
  },
  {
    id: 'fh.base', position: 'Front Headlock', name: 'Kopf kontrolliert', role: 'top', zone: 'turtle-top', pose: 'headlock', movement: 'ground',
    actions: [
      act('guillotine-front', 'Guillotine', 'High Elbow', 'submission', 'choke', 'fh.base', 1, 'Die Handgelenkkante liegt unter dem Kinn, der Ellbogen zeigt hoch. Brust raus und Hüfte nach vorne.', { tap: 'head-guillotine', counters: [re('Er greift deine Hand', 1, ['darce', 'go-behind-fh']), re('Er drückt nach vorne', 2, ['anaconda', 'go-behind-fh'])] }),
      act('darce', 'Darce Choke', 'Unter Achsel zum Nacken', 'submission', 'choke', 'fh.base', 1.1, 'Dein Arm geht unter seiner Achsel durch und vor dem Hals zum Nacken. Dann mit dem anderen Bizeps schließen.', { tap: 'darce', counters: [re('Er nimmt den Ellbogen zurück', 1, ['guillotine-front', 'go-behind-fh']), re('Er hebt den Kopf', 2, ['guillotine-front'])] }),
      act('anaconda', 'Anaconda Choke', 'Um Hals, unter Achsel', 'submission', 'choke', 'fh.base', 1.1, 'Dein Arm geht vom Hals aus unter seiner Achsel durch. Griff schließen, dann über die Schulter rollen.', { tap: 'anaconda', counters: [re('Er macht sich breit', 1, ['go-behind-fh', 'darce'])] }),
      act('go-behind-fh', 'Go Behind', 'Hinter ihn laufen', 'control', 'around', 'tt.base', 0.9, 'Du hältst den Kopf unten, läufst um seine Schulter herum und bist hinter ihm.', { circle: true }),
    ],
  },
  {
    id: 'tb.base', position: 'Turtle unten', name: 'Auf den Knien', role: 'bottom', zone: 'turtle', pose: 'turtle~', movement: 'ground',
    actions: [
      act('granby', 'Granby Roll', 'Über die Schulter rollen', 'escape', 'roll', 'cgb.upright', 1.2, 'Hüfte hoch, über die Schultern rollen und die Beine zwischen euch bringen.', { via: 'granby-mid~', circle: true, counters: [re('Er hält deine Hüfte fest', 1, ['sit-out', 'single-turtle'])] }),
      act('sit-out', 'Sit Out', 'Durchsitzen, rausdrehen', 'escape', 'twist', 'stand.neutral', 1.1, 'Ein Bein schießt nach vorne durch, du drehst dich raus, schaust ihn an und stehst auf.', { circle: true, counters: [re('Er folgt deiner Drehung', 1, ['single-turtle', 'reguard-turtle'])] }),
      singleFromKnees('single-turtle'),
      act('reguard-turtle', 'Re-guard', 'Zurück in die Half Guard', 'escape', 'guard', 'hb.shield', 0.9, 'Du setzt dich auf eine Hüfte, drehst dich zu ihm und bringst das Knie dazwischen.', { circle: true }),
    ],
  },
  // ---------------------------------------------------------------- Escape aus Ashi Garami
  {
    id: 'ab.held', position: 'Ashi Garami', name: 'Er hat dein Bein', role: 'top', zone: 'legs', pose: 'ashi~', movement: 'ground',
    actions: [
      act('hand-fight-ankle', 'Hand Fight', 'Griff vom Fuß lösen', 'escape', 'release', 'ab.free', 0.6, 'Beide Hände an seinen Griff, zuerst die obere Hand lösen. Ohne Griff gibt es keinen Fußhebel.', { counters: [re('Er klemmt den Arm fester', 1, ['boot', 'come-forward'])] }),
      act('boot', 'Boot', 'Zehen anziehen', 'escape', 'up', 'ab.free', 0.5, 'Fuß anziehen wie in einem Stiefel und das Bein tief reinstellen. Das nimmt den Druck von der Achillessehne.'),
      act('come-forward', 'Come Forward', 'Nach vorne aufsetzen', 'escape', 'up', 'ab.free', 0.7, 'Du kommst nach vorne über deinen Fuß. Liegt er auf dem Rücken, kann er die Hüfte nicht strecken.', { counters: [re('Er schiebt dich zurück', 1, ['hand-fight-ankle', 'boot'])] }),
      act('foot-on-hip', 'Foot on Hip', 'Freien Fuß an die Hüfte', 'escape', 'leg', 'ab.free', 0.6, 'Der freie Fuß drückt gegen seine Hüfte und schafft Abstand.', { counters: [re('Er rückt nach', 2, ['boot', 'hand-fight-ankle'])] }),
    ],
  },
  {
    id: 'ab.free', position: 'Ashi Garami', name: 'Druck raus', role: 'top', zone: 'legs', pose: 'ashi-free~', movement: 'ground',
    actions: [
      act('pull-heel', 'Heel Slip', 'Ferse rausziehen', 'escape', 'pull', 'og.legs', 0.9, 'Knie zusammen, Ferse drehen und das Bein rausziehen. Du stehst danach vor seinen Beinen.', { counters: [re('Er fängt den Fuß wieder', 2, ['standup-ashi'])] }),
      act('standup-ashi', 'Technical Stand-up', 'Aufstehen und raus', 'escape', 'up', 'stand.neutral', 1, 'Hand hinten aufstützen, Hüfte heben, aufstehen und das Bein zurückziehen.'),
    ],
  },
]
