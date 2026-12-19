import { act, re, vary } from './kit.ts'
import type { StateDef } from './types.ts'

/* Closed Guard unten und alle offenen Guards unten */

const gripInfo = 'Eine Hand am Kragen, eine am Ärmel. Mit diesen Griffen kontrollierst du seine Haltung und seinen Arm.'
const breakPosture = act('break-posture', 'Break Posture', 'Haltung brechen', 'setup', 'down', 'cgb.broken', 0.6,
  'Knie zur Brust ziehen und mit den Armen nach unten reißen. Liegt er auf dir, kann er weder passen noch aufstehen.', {
    counters: [
      re('Er richtet sich auf', 1, ['scissor-sweep', 'hip-bump'], 'cgb.grips'),
      re('Er stützt die Hand ab', 2, ['kimura-grip', 'hip-bump'], 'cgb.posted', ['hand-posted']),
    ],
  })
const hipBump = act('hip-bump', 'Hip Bump Sweep', 'Aufsetzen, Hüfte rein', 'sweep', 'hip', 'mt.low', 1,
  'Du setzt dich auf, stützt dich auf eine Hand, greifst über seine Schulter und stößt ihn mit der Hüfte um.', {
    via: 'cg-posted', needs: ['grips-guard', 'grips-guard-nogi', 'break-posture', 'kimura-grip', 'head-control'],
    counters: [
      re('Er stützt die Hand ab', 1, ['kimura-grip'], 'cgb.posted', ['hand-posted']),
      re('Er drückt dich nach unten zurück', 2, ['head-control', 'overhook'], 'cgb.broken'),
    ],
  })
const scissor = act('scissor-sweep', 'Scissor Sweep', 'Schienbein quer, Schere', 'sweep', 'sweepLeg', 'mt.low', 1.1,
  'Ein Schienbein liegt quer vor seinem Bauch, das andere Bein fegt am Boden. Dazu ziehst du ihn mit den Griffen auf dich.', {
    via: 'sweep-mid', needs: ['break-posture', 'cross-collar'],
    counters: [
      re('Er setzt sich schwer nach hinten', 1, ['break-posture', 'angle']),
      re('Er stellt das Knie auf', 2, ['arm-drag-guard', 'angle', 'break-posture']),
    ],
  })
const armDrag = act('arm-drag-guard', 'Arm Drag', 'Arm vorbeiziehen', 'control', 'drag', 'bt.belt', 1.1,
  'Du ziehst seinen Arm quer über deinen Körper, rutschst mit der Hüfte raus und kommst auf seinen Rücken.', {
    circle: true, needs: ['break-posture', 'grips-guard', 'grips-guard-nogi', 'underhook-butterfly'],
    counters: [re('Er zieht den Ellbogen zurück', 1, ['break-posture', 'underhook-butterfly']), re('Er drückt sich auf dich', 2, ['break-posture', 'underhook-butterfly'])],
  })
const overhook = act('overhook', 'Overhook', 'Arm über seinen Arm', 'grip', 'hook', 'cgb.overhook', 0.55,
  'Dein Arm umschlingt seinen Arm von außen und klemmt ihn fest. Er kann sich kaum noch aufrichten.', {
    counters: [re('Er zieht den Arm raus', 1, ['angle', 'head-control']), re('Er stützt die Hand ab', 2, ['kimura-grip'], undefined, ['hand-posted'])],
  })
const angle = act('angle', 'Angle', 'Hüfte seitlich raus', 'setup', 'hip', 'cgb.angle', 0.6,
  'Du schiebst die Hüfte zur Seite und drehst dich quer zu ihm. Erst mit diesem Winkel gehen Armbar, Triangle und Omoplata. Geht auch mit dem Joystick zur Seite.')
const kimuraGrip = act('kimura-grip', 'Kimura Grip', 'Doppelgriff am Handgel.', 'grip', 'lock', 'cgb.kimura', 0.65,
  'Eine Hand greift sein Handgelenk, der andere Arm geht über seinen Oberarm und greift dein eigenes Handgelenk. Klappt, wenn er die Hand auf der Matte hat.', { when: 'hand-posted' })
const guillotine = act('guillotine-guard', 'Guillotine', 'Arm um den Hals', 'submission', 'choke', 'cgb.broken', 0.9,
  'Dein Arm geht um seinen Hals, die Hände schließen sich, die Guard bleibt zu. Dann Hüfte strecken und hochziehen.', {
    tap: 'guillotine-tap',
    counters: [re('Er zieht den Kopf raus', 1, ['overhook', 'break-posture', 'hip-bump', 'kimura']), re('Er drückt die Schulter auf dich', 3, ['angle', 'hip-bump', 'kimura'])],
  })
const triangleShoot = act('shoot-leg', 'Triangle Entry', 'Ein Arm rein, einer raus', 'setup', 'triangle', 'tri.entry', 0.7,
  'Ein Bein geht über seine Schulter hinter den Nacken. Ein Arm ist drin, einer draußen.', {
    counters: [re('Er zieht den Ellbogen an', 1, ['armbar-guard', 'high-guard', 'spider-sweep', 'lasso']), re('Er richtet sich auf', 2, ['omoplata', 'pendulum-sweep', 'spider-sweep', 'extend-leg'])],
  })
const armbarSwitch = act('armbar-switch', 'Armbar', 'Vom Triangle zum Arm', 'submission', 'armbar', 'cgb.angle', 0.9,
  'Sein Arm liegt schon über deiner Brust. Du schwingst das Bein über den Kopf und streckst die Hüfte gegen den Ellbogen.', {
    tap: 'armbar-guard', counters: [re('Er beugt den Arm und stapelt dich', 2, ['omoplata', 'triangle-finish', 'cut-angle']), re('Er dreht den Daumen raus', 3, ['omoplata', 'lock-triangle', 'cut-angle'])],
  })
const omoplata = act('omoplata', 'Omoplata', 'Bein über die Schulter', 'control', 'twist', 'omo.base', 1,
  'Dein Bein geht über seine Schulter, du drehst dich neben ihn und setzt dich auf. Sein Arm liegt hinter seinem Rücken fest.', {
    circle: true, counters: [re('Er richtet sich auf', 1, ['shoot-leg', 'lock-triangle', 'armbar-switch']), re('Er zieht den Arm frei', 2, ['armbar-guard', 'shoot-leg', 'lock-triangle', 'triangle-finish'])],
  })
const reClose = (id: string, info: string) => act(id, 'Close Guard', 'Beine wieder schließen', 'setup', 'guard', 'cgb.upright', 0.7, info)
const slxEntry = act('slx-entry', 'Single Leg X', 'Unter sein Bein', 'control', 'leg', 'slx.base', 0.8,
  'Er steht. Du rutschst unter ihn, ein Fuß an die Hüfte, das andere Bein von innen um sein Bein, sein Knöchel ist unter deinem Arm.', {
    counters: [re('Er zieht das Bein zurück', 2, ['pull-down', 'dlr-hook', 'double-ankle', 'close-butterfly', 'underhook-butterfly'])],
  })
const techStand = act('technical-standup', 'Technical Stand-up', 'Sicher aufstehen', 'sweep', 'up', 'stand.single-leg', 0.9,
  'Eine Hand stützt hinten, die Hüfte hebt ab, das Bein schwingt zurück. Sein Bein hältst du dabei fest und stehst im Single Leg.', {
    counters: [re('Er drückt dich wieder runter', 1, ['ashi-garami', 'slx-sweep', 'lock-ankle', 'hip-extension'])],
  })

export const guardStates: StateDef[] = [
  {
    id: 'cgb.upright', position: 'Closed Guard unten', name: 'Gegner aufrecht', role: 'bottom', zone: 'guard', pose: 'cg-upright', movement: 'ground',
    actions: [
      act('grips-guard', 'Grips', 'Kragen + Ärmel', 'grip', 'grip', 'cgb.grips', 0.5, gripInfo, {
        mode: 'gi', counters: [re('Er löst deinen Griff', 2, ['hip-bump', 'open-guard'])],
      }),
      act('grips-guard-nogi', 'Collar Tie', 'Nacken + Handgelenk', 'grip', 'grip', 'cgb.grips', 0.5, 'Eine Hand am Nacken, die andere am Handgelenk. Das ersetzt im No-Gi die Stoffgriffe.', {
        mode: 'nogi', counters: [re('Er schiebt deine Hand weg', 2, ['hip-bump', 'open-guard'])],
      }),
      vary(hipBump, { counters: [re('Er stützt die Hand ab', 1, ['kimura-grip'], 'cgb.posted', ['hand-posted']), re('Er drückt dich nach unten', 2, ['head-control', 'overhook'], 'cgb.broken')] }),
      act('open-guard', 'Butterfly Guard', 'Öffnen, Haken innen', 'setup', 'guard', 'bf.base', 0.8,
        'Du öffnest die Beine, setzt dich auf und stellst beide Füße als Haken innen an seine Oberschenkel.'),
      act('feet-on-hips', 'Feet on Hips', 'Öffnen, er steht auf', 'setup', 'leg', 'cgb.standing', 0.8,
        'Du öffnest und stellst die Füße auf seine Hüfte. Er steht auf, und du kommst in die Guards gegen stehende Gegner.'),
    ],
  },
  {
    id: 'cgb.standing', position: 'Open Guard unten', name: 'Gegner steht', role: 'bottom', zone: 'guard', pose: 'cg-stand', movement: 'ground',
    actions: [
      act('dlr-hook', 'De La Riva', 'Haken außen ums Bein', 'control', 'hook', 'dlr.base', 0.7,
        'Dein äußeres Bein hakt von außen um sein vorderes Bein, die Hand greift die Ferse.', { mode: 'gi', counters: [re('Er dreht das Knie raus', 2, ['slx-entry', 'spider-feet'])] }),
      act('spider-feet', 'Spider Guard', 'Füße auf seine Bizeps', 'control', 'leg', 'spider.base', 0.7,
        'Beide Ärmel fest, die Füße stehen auf seinen Bizeps. So hältst du ihn auf Abstand und ziehst ihn aus dem Gleichgewicht.', { mode: 'gi', counters: [re('Er reißt einen Ärmel los', 2, ['dlr-hook', 'slx-entry'])] }),
      slxEntry,
      act('double-ankle', 'Double Ankle Sweep', 'Knöchel halten, drücken', 'sweep', 'sweepLeg', 'mt.low', 1.1,
        'Du hältst beide Knöchel fest und drückst mit den Füßen gegen seine Hüfte. Er fällt nach hinten, du kommst mit hoch.', {
          mode: 'nogi', via: 'tripod-mid', needs: ['feet-on-hips'], counters: [re('Er macht einen Schritt zurück', 1, ['slx-entry', 'pull-down'])],
        }),
      act('pull-down', 'Break Posture', 'Nach unten ziehen', 'setup', 'down', 'cgb.broken', 0.8,
        'Du ziehst ihn mit Armen und Beinen nach unten und schließt die Guard wieder.', { counters: [re('Er bleibt stabil stehen', 1, ['slx-entry'])] }),
    ],
  },
  {
    id: 'cgb.grips', position: 'Closed Guard unten', name: 'Griffe', role: 'bottom', zone: 'guard', pose: 'cg-grips', poseNoGi: 'cg-grips-nogi', movement: 'ground',
    actions: [
      vary(breakPosture, {
        counters: [re('Er richtet sich auf', 1, ['scissor-sweep']), re('Er stützt die Hand ab', 2, ['kimura-grip', 'hip-bump'], 'cgb.posted', ['hand-posted'])],
      }),
      vary(scissor, { counters: [re('Er setzt sich schwer nach hinten', 1, ['break-posture']), re('Er stellt das Knie auf', 2, ['arm-drag-guard', 'break-posture'])] }),
      vary(armDrag, { counters: [re('Er zieht den Ellbogen zurück', 1, ['break-posture', 'scissor-sweep']), re('Er drückt sich auf dich', 2, ['overhook', 'head-control'], 'cgb.broken')] }),
      act('cross-collar', 'Cross Collar Grip', 'Tief in den Kragen', 'grip', 'grip', 'cgb.collar', 0.55,
        'Eine Hand greift überkreuz tief in seinen Kragen, Daumen außen. Das bedroht Würger, Sweep und Armbar zugleich.', {
          mode: 'gi', counters: [re('Er hält deine Hand fest', 2, ['arm-drag-guard', 'scissor-sweep'])],
        }),
      act('two-on-one-guard', 'Wrist Control', 'Beide Hände, ein Arm', 'grip', 'lock', 'cgb.angle', 0.65,
        'Du nimmst ein Handgelenk mit beiden Händen und ziehst den Arm quer über deine Brust. Die Hüfte geht gleich mit raus.', {
          mode: 'nogi', counters: [re('Er reißt den Arm zurück', 1, ['break-posture', 'scissor-sweep'])],
        }),
    ],
  },
  {
    id: 'cgb.broken', position: 'Closed Guard unten', name: 'Haltung gebrochen', role: 'bottom', zone: 'guard', pose: 'cg-broken', movement: 'ground', stick: angle,
    actions: [
      vary(overhook, { counters: [re('Er zieht den Arm raus', 1, ['angle']), re('Er stützt die Hand ab', 2, ['kimura-grip'], undefined, ['hand-posted'])] }),
      act('head-control', 'Head Control', 'Kopf unten halten', 'grip', 'down', 'cgb.head', 0.45,
        'Beide Hände hinter seinem Kopf, die Ellbogen eng. So kommt er nicht mehr in die Haltung zurück.'),
      vary(angle, { counters: [re('Er rückt mit den Knien nach', 2, ['overhook', 'head-control'])] }),
      kimuraGrip,
    ],
  },
  {
    id: 'cgb.head', position: 'Closed Guard unten', name: 'Kopf kontrolliert', role: 'bottom', zone: 'guard', pose: 'cg-head', movement: 'ground', stick: angle,
    actions: [
      vary(overhook, { counters: [re('Er zieht den Arm raus', 1, ['angle']), re('Er stützt die Hand ab', 2, ['kimura-grip'], undefined, ['hand-posted'])] }),
      angle,
      vary(guillotine, { counters: [re('Er zieht den Kopf raus', 1, ['overhook', 'angle']), re('Er drückt die Schulter auf dich', 3, ['angle'])] }),
      kimuraGrip,
    ],
  },
  {
    id: 'cgb.posted', position: 'Closed Guard unten', name: 'Er stützt die Hand ab', role: 'bottom', zone: 'guard', pose: 'cg-posted', movement: 'ground',
    actions: [
      vary(kimuraGrip, { when: undefined }),
      vary(hipBump, { counters: [re('Er hält mit dem Arm dagegen', 1, ['kimura-grip', 'guillotine-guard'])] }),
      vary(guillotine, { needs: ['hip-bump', 'break-posture', 'kimura-grip'], counters: [re('Er zieht den Kopf raus', 1, ['kimura-grip', 'hip-bump'])] }),
      vary(breakPosture, { counters: [re('Er richtet sich auf', 1, ['hip-bump', 'kimura-grip'])] }),
    ],
  },
  {
    id: 'cgb.overhook', position: 'Closed Guard unten', name: 'Overhook', role: 'bottom', zone: 'guard', pose: 'cg-overhook', movement: 'ground', stick: angle,
    actions: [
      act('high-guard', 'High Guard', 'Beine hoch am Rücken', 'setup', 'up', 'cgb.angle', 0.6,
        'Du kletterst mit den Beinen hoch bis unter seine Schulterblätter. Sein Arm ist isoliert, der Winkel kommt fast von selbst.'),
      act('cross-choke-guard', 'Cross Collar Choke', 'Beide Hände im Kragen', 'submission', 'choke', 'cgb.overhook', 0.9,
        'Beide Hände tief im Kragen, die Handgelenke drehen ein, die Ellbogen ziehen nach außen und du holst ihn auf dich.', {
          mode: 'gi', tap: 'cg-choke', counters: [re('Er drückt sich hoch', 1, ['pendulum-sweep', 'high-guard']), re('Er hält deinen Ellbogen fest', 3, ['shoot-leg', 'high-guard'])],
        }),
      act('pendulum-sweep', 'Pendulum Sweep', 'Bein schwingt, er kippt', 'sweep', 'sweepLeg', 'mt.low', 1.1,
        'Ein Bein schwingt wie ein Pendel unter seine Achsel, der Schwung kippt ihn zur Seite des Overhooks.', {
          via: 'sweep-mid', needs: ['overhook'], counters: [re('Er stellt das Bein raus', 1, ['high-guard', 'shoot-leg']), re('Er zieht den Arm zurück', 3, ['high-guard'])],
        }),
      vary(triangleShoot, { counters: [re('Er zieht den Ellbogen an', 1, ['high-guard', 'pendulum-sweep']), re('Er richtet sich auf', 2, ['pendulum-sweep'])] }),
    ],
  },
  {
    id: 'cgb.collar', position: 'Closed Guard unten', name: 'Kragen-Griff', role: 'bottom', zone: 'guard', pose: 'cg-collar', movement: 'ground', stick: angle,
    actions: [
      act('cross-choke-guard', 'Cross Collar Choke', 'Beide Hände im Kragen', 'submission', 'choke', 'cgb.collar', 0.9,
        'Die zweite Hand greift den anderen Kragen. Handgelenke eindrehen, Ellbogen nach außen, Brust an Brust.', {
          mode: 'gi', tap: 'cg-choke', needs: ['cross-collar'], counters: [re('Er blockt deine zweite Hand', 1, ['angle', 'scissor-sweep']), re('Er richtet sich auf', 2, ['scissor-sweep', 'hip-bump'])],
        }),
      vary(scissor, { counters: [re('Er setzt sich schwer nach hinten', 1, ['angle', 'hip-bump']), re('Er stellt das Knie auf', 2, ['cross-choke-guard', 'angle'])] }),
      angle,
      vary(hipBump, { counters: [re('Er stützt die Hand ab', 1, ['kimura-grip'], 'cgb.posted', ['hand-posted'])] }),
    ],
  },
  {
    id: 'cgb.kimura', position: 'Closed Guard unten', name: 'Kimura-Griff', role: 'bottom', zone: 'guard', pose: 'kimura-guard', movement: 'ground',
    actions: [
      act('kimura', 'Kimura', 'Arm hinter den Rücken', 'submission', 'twist', 'cgb.kimura', 1,
        'Hüfte raus, seinen Ellbogen eng an deine Brust und die Hand hinter seinen Rücken nach oben drehen.', {
          tap: 'kimura-guard-tap', needs: ['kimura-grip'],
          counters: [re('Er hält seinen Gürtel fest', 1, ['hip-bump']), re('Er zieht den Arm weg', 2, ['guillotine-guard'], undefined, ['arm-pulled'])],
        }),
      vary(guillotine, { when: 'arm-pulled', counters: [re('Er zieht den Kopf raus', 2, ['hip-bump', 'kimura'])] }),
      vary(hipBump, { counters: [re('Er lehnt sich dagegen', 1, ['kimura', 'guillotine-guard'], undefined, ['arm-pulled'])] }),
      act('kimura-back', 'Back Take', 'Mit dem Griff zum Rücken', 'control', 'around', 'bt.belt', 1.1,
        'Du behältst den Griff, rutschst mit der Hüfte raus und kletterst auf seinen Rücken.', { circle: true, counters: [re('Er dreht sich zu dir', 2, ['kimura', 'hip-bump'])] }),
    ],
  },
  {
    id: 'cgb.angle', position: 'Closed Guard unten', name: 'Winkel, Arm isoliert', role: 'bottom', zone: 'guard', pose: 'cg-angle', movement: 'ground',
    actions: [
      act('armbar-guard', 'Armbar', 'Bein über den Kopf', 'submission', 'armbar', 'cgb.angle', 1,
        'Ein Bein liegt am Rücken, das andere geht über seinen Kopf. Knie zusammen, Daumen nach oben, Hüfte strecken.', {
          tap: 'armbar-guard', needs: ['angle', 'high-guard', 'two-on-one-guard'],
          counters: [re('Er zieht den Ellbogen raus', 1, ['shoot-leg']), re('Er stapelt dich', 2, ['omoplata', 'shoot-leg'])],
        }),
      vary(triangleShoot, { counters: [re('Er zieht den Ellbogen an', 1, ['armbar-guard']), re('Er richtet sich auf', 2, ['omoplata', 'armbar-guard'])] }),
      vary(omoplata, { counters: [re('Er richtet sich auf', 1, ['shoot-leg', 'armbar-guard']), re('Er zieht den Arm frei', 2, ['shoot-leg'])] }),
    ],
  },
  {
    id: 'tri.entry', position: 'Triangle', name: 'Einstieg', role: 'bottom', zone: 'guard', pose: 'tri-entry', movement: 'ground',
    actions: [
      act('lock-triangle', 'Lock Figure-4', 'Knie über den Knöchel', 'grip', 'triangle', 'tri.locked', 0.6,
        'Die Kniekehle schließt sich über deinem eigenen Knöchel. Zieh am Schienbein, nicht am Fuß.', {
          counters: [re('Er richtet sich auf', 1, ['pull-head', 'omoplata', 'armbar-switch']), re('Er drückt gegen dein Knie', 2, ['omoplata', 'armbar-switch'])],
        }),
      act('pull-head', 'Pull Head Down', 'Kopf runterziehen', 'setup', 'down', 'tri.entry', 0.45,
        'Beide Hände ziehen seinen Kopf nach unten. Ohne gebrochene Haltung bekommst du das Dreieck nicht zu.'),
      vary(armbarSwitch, { counters: [re('Er stapelt dich', 2, ['omoplata', 'pull-head']), re('Er dreht den Daumen raus', 3, ['omoplata', 'lock-triangle'])] }),
      vary(omoplata, { counters: [re('Er richtet sich auf', 1, ['lock-triangle', 'armbar-switch']), re('Er zieht den Arm frei', 2, ['lock-triangle'])] }),
    ],
  },
  {
    id: 'tri.locked', position: 'Triangle', name: 'Geschlossen', role: 'bottom', zone: 'guard', pose: 'tri-locked', movement: 'ground',
    stick: act('cut-angle', 'Cut Angle', 'Seitlich eindrehen', 'setup', 'hip', 'tri.angled', 0.6, 'Du drehst dich quer, bis du in sein Ohr schaust.'),
    actions: [
      act('cut-angle', 'Cut Angle', 'Seitlich eindrehen', 'setup', 'hip', 'tri.angled', 0.6,
        'Du drehst dich quer, bis du in sein Ohr schaust. So drückt der Oberschenkel auf die Halsseite. Geht auch mit dem Joystick.'),
      act('triangle-finish', 'Squeeze', 'Kopf ziehen, zudrücken', 'submission', 'triangle', 'tri.locked', 0.8,
        'Kopf nach unten ziehen, Knie zusammendrücken, Hüfte heben. Mit Winkel geht es deutlich leichter.', {
          tap: 'tri-tap', needs: ['cut-angle'], counters: [re('Er macht die Schultern breit', 1, ['cut-angle', 'armbar-switch']), re('Er steht auf und stapelt', 2, ['armbar-switch', 'cut-angle'])],
        }),
      vary(armbarSwitch, { counters: [re('Er stapelt dich', 2, ['cut-angle']), re('Er dreht den Daumen raus', 3, ['cut-angle', 'triangle-finish'])] }),
    ],
  },
  {
    id: 'tri.angled', position: 'Triangle', name: 'Mit Winkel', role: 'bottom', zone: 'guard', pose: 'tri-angle', movement: 'ground',
    actions: [
      act('triangle-finish', 'Squeeze', 'Kopf ziehen, zudrücken', 'submission', 'triangle', 'tri.angled', 0.8,
        'Kopf nach unten ziehen, Knie zusammendrücken, Hüfte heben. Sein eigener Arm drückt die zweite Halsseite zu.', {
          tap: 'tri-tap', counters: [re('Er versteckt den Arm', 2, ['armbar-switch', 'omoplata']), re('Er richtet sich auf', 1, ['armbar-switch', 'omoplata'])],
        }),
      vary(armbarSwitch, { counters: [re('Er beugt den Arm', 2, ['triangle-finish', 'omoplata']), re('Er dreht den Daumen raus', 3, ['omoplata'])] }),
      vary(omoplata, { counters: [re('Er richtet sich auf', 1, ['triangle-finish', 'armbar-switch'])] }),
    ],
  },
  {
    id: 'omo.base', position: 'Omoplata', name: 'Schulter kontrolliert', role: 'bottom', zone: 'guard', pose: 'omoplata', movement: 'ground',
    actions: [
      act('omoplata-finish', 'Omoplata', 'Nach vorne lehnen', 'submission', 'twist', 'omo.base', 1,
        'Hüfte eng an seine Schulter, aufsetzen und langsam nach vorne lehnen. Seine Hand geht Richtung Kopf.', {
          tap: 'omoplata-tap', needs: ['hold-hip'], counters: [re('Er rollt nach vorne', 1, ['omoplata-sweep', 'hold-hip']), re('Er stellt ein Bein auf', 2, ['omoplata-sweep', 'triangle-back'])],
        }),
      act('hold-hip', 'Hip Control', 'Seine Hüfte festhalten', 'grip', 'grip', 'omo.base', 0.45,
        'Dein Arm liegt über seinem Rücken und hält die Hüfte fest. Dann kann er nicht nach vorne rollen.'),
      act('omoplata-sweep', 'Omoplata Sweep', 'Ihn über sich rollen', 'sweep', 'roll', 'st.base', 1.1,
        'Du hältst seinen Arm fest und rollst ihn über die Schulter auf den Rücken. Du kommst oben an der Seite an.', { circle: true, counters: [re('Er macht sich flach', 2, ['omoplata-finish', 'triangle-back'])] }),
      act('triangle-back', 'Triangle', 'Zurück ins Dreieck', 'setup', 'triangle', 'tri.entry', 0.9,
        'Zieht er sich raus, kommt dein Bein zurück über seine Schulter und du landest wieder im Triangle.', { circle: true }),
    ],
  },

  // ---------------------------------------------------------------- Butterfly
  {
    id: 'bf.base', position: 'Butterfly Guard', name: 'Haken innen', role: 'bottom', zone: 'guard', pose: 'butterfly', poseNoGi: 'butterfly-nogi', movement: 'ground',
    actions: [
      act('underhook-butterfly', 'Underhook', 'Arm unter seine Achsel', 'grip', 'hook', 'bf.under', 0.55,
        'Dein Arm geht unter seiner Achsel durch auf den Rücken, der Kopf kommt an seine Brust.', { counters: [re('Er klemmt den Ellbogen an', 1, ['arm-drag-guard']), re('Er steht auf', 2, ['slx-entry'], undefined, ['stands'])] }),
      vary(armDrag, { needs: undefined, counters: [re('Er zieht den Ellbogen zurück', 1, ['underhook-butterfly']), re('Er steht auf', 2, ['slx-entry'], undefined, ['stands'])] }),
      vary(slxEntry, { when: 'stands', counters: [re('Er zieht das Bein zurück', 2, ['underhook-butterfly', 'close-butterfly'])] }),
      reClose('close-butterfly', 'Du rutschst nach vorne, legst dich zurück und schließt die Beine wieder hinter ihm.'),
    ],
  },
  {
    id: 'bf.under', position: 'Butterfly Guard', name: 'Underhook', role: 'bottom', zone: 'guard', pose: 'butterfly-under', movement: 'ground',
    actions: [
      act('trap-sleeve', 'Sleeve Grip', 'Freien Arm fangen', 'grip', 'grip', 'bf.ready', 0.5,
        'Du hältst den Ärmel auf der anderen Seite. Ohne diesen Arm kann er sich beim Sweep nicht abstützen.', { mode: 'gi', counters: [re('Er versteckt die Hand', 2, ['come-up-butterfly', 'arm-drag-guard'])] }),
      act('trap-overhook', 'Overhook', 'Freien Arm fangen', 'grip', 'hook', 'bf.ready', 0.5,
        'Du klemmst seinen anderen Arm mit einem Overhook ein. Ohne diesen Arm kann er sich beim Sweep nicht abstützen.', { mode: 'nogi', counters: [re('Er versteckt die Hand', 2, ['come-up-butterfly', 'arm-drag-guard'])] }),
      act('come-up-butterfly', 'Come Up', 'Auf die Knie kommen', 'sweep', 'up', 'dog.base', 0.9,
        'Mit dem Underhook schiebst du dich hoch auf die Knie neben ihn. Das ist die Dogfight-Position.', { circle: true, counters: [re('Er drückt mit dem Whizzer', 2, ['trap-sleeve', 'trap-overhook'])] }),
      vary(armDrag, { counters: [re('Er zieht den Ellbogen zurück', 1, ['trap-sleeve', 'trap-overhook', 'come-up-butterfly'])] }),
    ],
  },
  {
    id: 'bf.ready', position: 'Butterfly Guard', name: 'Bereit zum Sweep', role: 'bottom', zone: 'guard', pose: 'butterfly-ready', movement: 'ground',
    actions: [
      act('butterfly-sweep', 'Butterfly Sweep', 'Haken heben, abrollen', 'sweep', 'lift', 'mt.low', 1.1,
        'Du fällst schräg zur Seite des gefangenen Arms und hebst mit dem anderen Haken sein Bein hoch.', {
          via: 'sweep-mid', needs: ['trap-sleeve', 'trap-overhook'], counters: [re('Er stellt das Bein raus', 1, ['come-up-butterfly']), re('Er befreit die Hand', 3, ['come-up-butterfly', 'arm-drag-guard'])],
        }),
      act('come-up-butterfly', 'Come Up', 'Auf die Knie kommen', 'sweep', 'up', 'dog.base', 0.9,
        'Stützt er das Bein gegen den Sweep, schiebst du dich mit dem Underhook hoch auf die Knie.', { circle: true, counters: [re('Er drückt mit dem Whizzer', 2, ['butterfly-sweep'])] }),
      vary(armDrag, { counters: [re('Er zieht den Ellbogen zurück', 1, ['butterfly-sweep'])] }),
    ],
  },

  // ---------------------------------------------------------------- De La Riva, Spider, Lasso (Gi)
  {
    id: 'dlr.base', position: 'De La Riva', name: 'Haken gesetzt', role: 'bottom', zone: 'guard', pose: 'dlr', movement: 'ground',
    actions: [
      act('sleeve-ankle', 'Sleeve + Ankle', 'Ärmel und Ferse', 'grip', 'grip', 'dlr.grips', 0.5,
        'Eine Hand hält den Ärmel, die andere die Ferse. Damit kontrollierst du beide Seiten für den Sweep.', { counters: [re('Er reißt den Ärmel los', 2, ['back-take-dlr', 'close-dlr'])] }),
      act('back-take-dlr', 'Back Take', 'Unter das Bein rollen', 'control', 'around', 'bt.belt', 1.2,
        'Der Haken dreht sein Knie nach außen. Du rollst darunter durch und kommst hinter ihn.', { circle: true, needs: ['sleeve-ankle'], counters: [re('Er setzt sich auf dein Bein', 1, ['sleeve-ankle', 'close-dlr']), re('Er dreht sich mit', 2, ['sleeve-ankle', 'tripod-sweep'])] }),
      reClose('close-dlr', 'Du ziehst ihn ran und schließt die Beine wieder hinter ihm.'),
    ],
  },
  {
    id: 'dlr.grips', position: 'De La Riva', name: 'Ärmel und Ferse', role: 'bottom', zone: 'guard', pose: 'dlr-grips', movement: 'ground',
    actions: [
      act('tripod-sweep', 'Tripod Sweep', 'Hüfte schieben, hakeln', 'sweep', 'sweepLeg', 'og.legs', 1.1,
        'Ein Fuß drückt gegen seine Hüfte, der andere Haken zieht am Standbein, die Hand hält die Ferse. Er fällt nach hinten, du stehst auf.', {
          via: 'tripod-mid', needs: ['sleeve-ankle'], counters: [re('Er verlagert das Gewicht nach vorne', 1, ['sickle-sweep', 'back-take-dlr']), re('Er befreit die Ferse', 3, ['back-take-dlr'])],
        }),
      act('sickle-sweep', 'Sickle Sweep', 'Standbein sicheln', 'sweep', 'sweepLeg', 'og.legs', 1.1,
        'Hat er die Beine versetzt, sichelt dein unteres Bein am Boden gegen die Achillessehne, der andere Fuß drückt die Hüfte.', {
          via: 'tripod-mid', needs: ['sleeve-ankle'], counters: [re('Er hebt den Fuß', 1, ['tripod-sweep']), re('Er geht in die Knie', 2, ['back-take-dlr', 'tripod-sweep'])],
        }),
      act('back-take-dlr', 'Back Take', 'Unter das Bein rollen', 'control', 'around', 'bt.belt', 1.2,
        'Der Haken dreht sein Knie nach außen. Du rollst darunter durch und kommst hinter ihn.', { circle: true, counters: [re('Er dreht sich mit', 2, ['tripod-sweep', 'sickle-sweep'])] }),
    ],
  },
  {
    id: 'spider.base', position: 'Spider Guard', name: 'Füße am Bizeps', role: 'bottom', zone: 'guard', pose: 'spider', movement: 'ground',
    actions: [
      act('lasso', 'Lasso', 'Bein um den Arm wickeln', 'control', 'twist', 'lasso.base', 0.6,
        'Dein Bein wickelt sich außen um seinen Arm, der Fuß klemmt unter der Achsel. Den Griff bekommt er kaum noch los.'),
      act('spider-sweep', 'Spider Sweep', 'Ein Bein streckt, kippen', 'sweep', 'lift', 'mt.low', 1.1,
        'Ein Bein streckt seinen Arm nach oben, das andere fegt sein Knie. Er kippt über die gestreckte Seite.', {
          via: 'sweep-mid', needs: ['lasso', 'extend-leg', 'spider-feet'], counters: [re('Er stellt das Bein breit', 1, ['shoot-leg', 'lasso']), re('Er drückt ein Knie runter', 2, ['shoot-leg'])],
        }),
      vary(triangleShoot, { counters: [re('Er zieht den Ellbogen an', 1, ['lasso', 'spider-sweep']), re('Er richtet sich auf', 2, ['spider-sweep'])] }),
      reClose('close-spider', 'Du ziehst ihn an den Ärmeln ran und schließt die Guard.'),
    ],
  },
  {
    id: 'lasso.base', position: 'Lasso Guard', name: 'Arm umwickelt', role: 'bottom', zone: 'guard', pose: 'lasso', movement: 'ground',
    actions: [
      act('lasso-sweep', 'Lasso Sweep', 'Über die Lasso-Seite', 'sweep', 'roll', 'mt.low', 1.1,
        'Du ziehst ihn über den eingewickelten Arm und hebst mit dem freien Bein. Er kann sich auf dieser Seite nicht abstützen.', {
          via: 'sweep-mid', counters: [re('Er lehnt sich zurück', 1, ['shoot-leg', 'extend-leg']), re('Er läuft um das Bein', 2, ['shoot-leg'])],
        }),
      vary(triangleShoot, { counters: [re('Er zieht den Ellbogen an', 1, ['lasso-sweep']), re('Er richtet sich auf', 2, ['lasso-sweep', 'extend-leg'])] }),
      act('extend-leg', 'Extend', 'Zurück auf den Bizeps', 'setup', 'leg', 'spider.base', 0.6, 'Du wickelst das Bein ab und stellst den Fuß wieder auf seinen Bizeps.'),
    ],
  },

  // ---------------------------------------------------------------- Single Leg X und Straight Ankle Lock
  {
    id: 'slx.base', position: 'Single Leg X', name: 'Unter seinem Bein', role: 'bottom', zone: 'guard', pose: 'slx', movement: 'ground',
    actions: [
      techStand,
      act('ashi-garami', 'Ashi Garami', 'Er setzt sich hin', 'control', 'leg', 'ashi.base', 0.9,
        'Du streckst die Hüfte und kippst ihn nach hinten. Er sitzt, sein Bein bleibt zwischen deinen Beinen gefangen.', { counters: [re('Er bleibt stehen', 2, ['technical-standup', 'slx-sweep'])] }),
      act('slx-sweep', 'Elevate Sweep', 'Hüfte hoch, er fällt', 'sweep', 'lift', 'og.legs', 1.1,
        'Hüfte hoch und nach vorne drücken, sein Knöchel bleibt fest. Er fällt nach hinten und du stehst auf.', { via: 'tripod-mid', counters: [re('Er stützt sich nach vorne ab', 1, ['technical-standup']), re('Er dreht das Knie raus', 3, ['ashi-garami', 'technical-standup'])] }),
    ],
  },
  {
    id: 'ashi.base', position: 'Straight Ankle Lock', name: 'Ashi Garami', role: 'bottom', zone: 'legs', pose: 'ashi', movement: 'ground',
    actions: [
      act('lock-ankle', 'Ankle Grip', 'Unterarm unter die Ferse', 'grip', 'lock', 'ashi.locked', 0.6,
        'Die Knochenkante deines Unterarms liegt knapp über der Ferse unter der Achillessehne. Dann schließt du den Griff an deiner Brust.', { counters: [re('Er stellt den Fuß tief rein', 1, ['technical-standup']), re('Er greift deine Hände', 2, ['technical-standup'])] }),
      techStand,
    ],
  },
  {
    id: 'ashi.locked', position: 'Straight Ankle Lock', name: 'Lock gesetzt', role: 'bottom', zone: 'legs', pose: 'ashi-locked', movement: 'ground',
    actions: [
      act('hip-extension', 'Ankle Lock', 'Hüfte strecken', 'submission', 'hip', 'ashi.locked', 1,
        'Schultern zurück, Brust raus und die Hüfte nach vorne strecken. Der Druck kommt aus dem Rücken, nicht aus den Armen.', {
          tap: 'ashi-tap', needs: ['lock-ankle'], counters: [re('Er kommt nach vorne hoch', 1, ['technical-standup', 'regrip-ankle']), re('Er zieht die Zehen an', 2, ['regrip-ankle'])],
        }),
      act('regrip-ankle', 'Regrip', 'Griff enger setzen', 'setup', 'grip', 'ashi.locked', 0.45, 'Du rutschst mit dem Unterarm näher an die Ferse und klemmst die Knie wieder zusammen.'),
      techStand,
    ],
  },
]
