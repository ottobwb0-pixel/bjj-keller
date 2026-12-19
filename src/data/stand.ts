import { act, re, vary } from './kit.ts'
import type { StateDef } from './types.ts'

const pullGuard = act('pull-guard', 'Pull Guard', 'In die Guard ziehen', 'setup', 'pull', 'cgb.upright', 1,
  'Du setzt dich kontrolliert ab und nimmst den Gegner zwischen deine Beine. Führt in die Closed Guard unten.', { via: 'pull-mid' })
const ouchi = act('ouchi-gari', 'Ouchi Gari', 'Bein innen sicheln', 'takedown', 'sweepLeg', 'cgt.inside', 1,
  'Große Innensichel: Dein Bein sichelt sein Standbein von innen, während du ihn nach hinten drückst. Du landest in seiner Guard.', {
    via: 'trip-mid', needs: ['kuzushi', 'underhook', 'body-lock'],
    counters: [
      re('Er zieht das Bein zurück', 1, ['level-change', 'body-lock']),
      re('Er verlagert das Gewicht nach vorne', 2, ['pull-guard', 'go-behind']),
    ],
  })
const goBehind = act('go-behind', 'Go Behind', 'Hinter ihn gehen', 'takedown', 'around', 'stand.back', 1.1,
  'Du gehst unter seinem Arm durch nach hinten und schließt die Hände um seine Hüfte.', {
    via: 'go-behind-mid', circle: true,
    counters: [re('Er dreht sich mit', 2, ['body-lock', 'outside-trip', 'lift-turn'])],
  })
const levelChange = act('level-change', 'Level Change', 'Hüfte tief, Kopf hoch', 'setup', 'down', 'stand.shot', 0.45,
  'Du senkst die Hüfte mit geradem Rücken. Erst dadurch kommst du an seine Beine.')
const singleLeg = act('single-leg', 'Single Leg', 'Ein Bein greifen', 'takedown', 'leg', 'stand.single-leg', 0.7,
  'Du greifst ein Bein mit beiden Armen, der Kopf bleibt oben an seiner Brust, und ziehst es eng an dich.', {
    counters: [
      re('Er zieht das Bein weg', 1, ['penetration-step']),
      re('Er sprawlt. Sein Kopf kommt tief', 2, ['snap-down'], 'stand.grips'),
    ],
  })

/** Stand, nach Abschnitt 6 der SPEC */
export const standStates: StateDef[] = [
  {
    id: 'stand.neutral', position: 'Stand', name: 'Neutral', role: 'stand', zone: 'stand', pose: 'neutral', movement: 'free',
    actions: [
      act('grips-gi', 'Grips', 'Kragen + Ärmel', 'grip', 'grip', 'stand.grips', 0.55,
        'Collar and Sleeve: Eine Hand greift seinen Kragen, die andere den Ärmel am Ellbogen. Damit steuerst du Haltung und Abstand.', {
          mode: 'gi', counters: [re('Er löst deinen Griff', 2, ['level-change', 'pull-guard'])],
        }),
      act('grips-nogi', 'Collar Tie', 'Nacken + Handgelenk', 'grip', 'grip', 'stand.grips', 0.55,
        'Eine Hand liegt am Nacken, die andere kontrolliert sein Handgelenk. Das ersetzt im No-Gi die Stoffgriffe.', {
          mode: 'nogi', counters: [re('Er schiebt deine Hand weg', 2, ['level-change', 'pull-guard'])],
        }),
      levelChange,
      pullGuard,
    ],
  },
  {
    id: 'stand.grips', position: 'Stand', name: 'Griffe', role: 'stand', zone: 'stand', pose: 'grips-gi', poseNoGi: 'grips-nogi', movement: 'coupled',
    actions: [
      act('kuzushi', 'Kuzushi', 'Gleichgewicht brechen', 'setup', 'tilt', 'stand.offbalance', 0.5,
        'Du ziehst ihn nach vorne auf die Zehen. Erst wenn er nicht mehr stabil steht, klappen Würfe.', {
          counters: [re('Er lehnt sich zurück', 1, ['underhook']), re('Er macht sich steif nach vorne', 2, ['snap-down', 'arm-drag'])],
        }),
      act('underhook', 'Underhook', 'Arm unter seine Achsel', 'grip', 'hook', 'stand.clinch', 0.65,
        'Dein Arm geht unter seiner Achsel durch bis zum Schulterblatt, die Hüfte kommt nah ran.', {
          counters: [re('Er klemmt den Ellbogen an', 1, ['snap-down', 'kuzushi']), re('Er streckt den Arm gegen dich', 2, ['arm-drag'])],
        }),
      act('snap-down', 'Snap Down', 'Kopf nach unten reißen', 'takedown', 'snap', 'fh.base', 0.7,
        'Du ziehst seinen Kopf ruckartig nach unten. Er stützt sich ab, du landest im Front Headlock.', {
          counters: [re('Er richtet sich auf', 1, ['underhook', 'kuzushi']), re('Er macht einen Schritt vor', 3, ['arm-drag'])],
        }),
      act('arm-drag', 'Arm Drag', 'Arm vorbeiziehen', 'takedown', 'drag', 'stand.back', 1.1,
        'Du ziehst seinen Arm quer an dir vorbei und läufst auf der freien Seite hinter ihn.', {
          via: 'arm-drag-mid', circle: true,
          counters: [re('Er zieht den Arm zurück', 1, ['kuzushi', 'snap-down']), re('Er dreht sich zu dir', 3, ['underhook'])],
        }),
    ],
  },
  {
    id: 'stand.offbalance', position: 'Stand', name: 'Aus dem Gleichgewicht', role: 'stand', zone: 'stand', pose: 'offbalance', poseNoGi: 'offbalance-nogi', movement: 'coupled',
    actions: [
      act('osoto-gari', 'Osoto Gari', 'Bein außen sicheln', 'takedown', 'sweepLeg', 'st.base', 1.1,
        'Große Außensichel: Du stellst dich neben ihn und sichelst sein Standbein von außen weg. Du landest direkt an der Seite.', {
          mode: 'gi', via: 'trip-mid', circle: true, needs: ['kuzushi'],
          counters: [re('Er setzt das Bein zurück', 1, ['ouchi-gari']), re('Er lehnt sich gegen den Wurf', 3, ['ouchi-gari', 'level-change'])],
        }),
      vary(ouchi, { counters: [re('Er zieht das Bein zurück', 1, ['level-change']), re('Er verlagert das Gewicht nach vorne', 2, ['pull-guard', 'level-change'])] }),
      levelChange,
      pullGuard,
    ],
  },
  {
    id: 'stand.clinch', position: 'Stand', name: 'Clinch mit Underhook', role: 'stand', zone: 'stand', pose: 'clinch', movement: 'coupled',
    actions: [
      act('body-lock', 'Body Lock', 'Hände um seine Hüfte', 'grip', 'lock', 'stand.bodylock', 0.6,
        'Beide Arme schließen sich um seinen unteren Rücken, Brust an Brust. Er kann die Hüfte nicht mehr wegziehen.', {
          counters: [re('Er schiebt die Hüfte weg', 1, ['go-behind']), re('Er klemmt einen Whizzer', 3, ['ouchi-gari', 'go-behind'])],
        }),
      vary(goBehind, { counters: [re('Er dreht sich mit', 2, ['body-lock'])] }),
      vary(ouchi, { counters: [re('Er zieht das Bein zurück', 1, ['body-lock']), re('Er verlagert das Gewicht nach vorne', 2, ['go-behind'])] }),
      act('release-clinch', 'Release', 'Zurück zu den Griffen', 'setup', 'release', 'stand.grips', 0.6,
        'Du löst den Underhook und gehst zurück auf Griffdistanz.', { category: 'defense' }),
    ],
  },
  {
    id: 'stand.bodylock', position: 'Stand', name: 'Body Lock', role: 'stand', zone: 'stand', pose: 'bodylock', movement: 'coupled',
    actions: [
      act('outside-trip', 'Outside Trip', 'Bein außen einhängen', 'takedown', 'sweepLeg', 'ht.shield', 1,
        'Du hängst dein Bein außen hinter seines und drückst ihn über diese Kante nach hinten. Er fängt dein Bein in der Half Guard.', {
          via: 'trip-mid', counters: [re('Er steigt über dein Bein', 1, ['lift-turn', 'go-behind']), re('Er verbreitert den Stand', 3, ['go-behind'])],
        }),
      act('lift-turn', 'Lift and Turn', 'Anheben und drehen', 'takedown', 'lift', 'st.base', 1.2,
        'Du hebst ihn aus den Beinen an, drehst und legst ihn kontrolliert ab.', {
          via: 'lift-mid', circle: true, needs: ['body-lock'], counters: [re('Er senkt die Hüfte', 1, ['outside-trip']), re('Er hakt ein Bein ein', 3, ['outside-trip', 'go-behind'])],
        }),
      vary(goBehind, { counters: [re('Er dreht sich mit', 2, ['outside-trip', 'lift-turn'])] }),
    ],
  },
  {
    id: 'stand.shot', position: 'Stand', name: 'Shot bereit', role: 'stand', zone: 'stand', pose: 'shot', movement: 'free',
    actions: [
      act('penetration-step', 'Penetration Step', 'Tiefer Schritt rein', 'takedown', 'shot', 'stand.double-leg', 0.7,
        'Das vordere Knie geht tief zwischen seine Beine, die Schulter kommt an die Hüfte. Einstieg zum Double Leg.', {
          counters: [
            re('Er sprawlt die Hüfte nach hinten', 1, ['snap-down', 'arm-drag'], 'stand.grips'),
            re('Er stellt ein Bein nach vorne', 2, ['single-leg']),
          ],
        }),
      singleLeg,
      act('posture-up-stand', 'Posture Up', 'Wieder aufrichten', 'setup', 'up', 'stand.neutral', 0.4,
        'Du kommst aus der tiefen Stellung zurück in den normalen Stand.', { category: 'defense' }),
    ],
  },
  {
    id: 'stand.double-leg', position: 'Stand', name: 'Double Leg', role: 'stand', zone: 'stand', pose: 'double-leg', movement: 'ground',
    actions: [
      act('turn-corner', 'Turn the Corner', 'Antreiben und abbiegen', 'takedown', 'around', 'st.base', 1,
        'Du treibst nach vorne und biegst seitlich ab, dein Kopf drückt in seine Rippen. Er fällt auf die Seite, du bist an den Beinen vorbei.', {
          circle: true, needs: ['penetration-step'], counters: [re('Er stemmt sich dagegen', 1, ['lift-finish']), re('Er hüpft mit', 2, ['lift-finish'])],
        }),
      act('lift-finish', 'Lift', 'Beine anheben', 'takedown', 'lift', 'ht.shield', 1,
        'Du richtest dich auf, hebst beide Beine an und legst ihn ab. Er rettet sich meist in die Half Guard.', {
          counters: [re('Er macht sich schwer', 1, ['turn-corner']), re('Er greift um deinen Rücken', 3, ['turn-corner'])],
        }),
    ],
  },
  {
    id: 'stand.single-leg', position: 'Stand', name: 'Single Leg', role: 'stand', zone: 'stand', pose: 'single-leg', movement: 'ground',
    actions: [
      act('run-pipe', 'Run the Pipe', 'Rückwärts abdrehen', 'takedown', 'twist', 'ht.shield', 1,
        'Du trittst mit dem hinteren Bein zurück und drückst mit der Schulter auf seinen Oberschenkel, bis er sich setzt.', {
          needs: ['head-up'], counters: [re('Er hüpft mit und bleibt stehen', 1, ['inside-trip-single']), re('Er drückt deinen Kopf weg', 2, ['head-up'])],
        }),
      act('inside-trip-single', 'Inside Trip', 'Standbein fegen', 'takedown', 'sweepLeg', 'cgt.inside', 1,
        'Während du sein Bein hältst, fegst du das andere Standbein. Er fällt auf den Rücken und schließt die Guard.', {
          via: 'trip-mid', needs: ['head-up'], counters: [re('Er springt über den Feger', 1, ['run-pipe']), re('Er lehnt sich auf dich', 3, ['run-pipe', 'head-up'])],
        }),
      act('head-up', 'Head Up', 'Kopf hoch, Haltung', 'setup', 'up', 'stand.single-leg', 0.5,
        'Kopf hoch und Rücken gerade, die Stirn drückt gegen seine Brust. Aus dieser Haltung klappen die Abschlüsse deutlich sicherer.'),
      act('back-off', 'Release', 'Bein loslassen', 'setup', 'release', 'stand.neutral', 0.7,
        'Du lässt das Bein los und gehst zurück auf Abstand.', { category: 'defense' }),
    ],
  },
  {
    id: 'stand.back', position: 'Stand', name: 'Hinter dem Gegner', role: 'stand', zone: 'stand', pose: 'back', movement: 'coupled',
    actions: [
      act('mat-return', 'Mat Return', 'Zurück auf die Matte', 'takedown', 'mat', 'bt.belt', 1.2,
        'Mit Seatbelt-Kontrolle bringst du ihn kontrolliert zu Boden und bleibst am Rücken.', {
          counters: [re('Er stellt die Beine breit', 1, ['hooks-in-stand']), re('Er löst deine Hände', 3, ['hooks-in-stand'])],
        }),
      act('hooks-in-stand', 'Hooks In', 'Beine einhängen', 'control', 'hook', 'bt.hooks', 1.1,
        'Beim Fallen hängst du beide Fersen innen an seine Oberschenkel und ziehst ihn mit nach hinten.', {
          counters: [re('Er beugt sich nach vorne ab', 1, ['mat-return']), re('Er geht auf die Knie', 2, ['seatbelt-hooks', 'front-headlock'], 'tt.base')],
        }),
      act('release-back', 'Release', 'Loslassen, neu starten', 'setup', 'release', 'stand.neutral', 0.9,
        'Du löst die Hände. Er dreht sich wieder zu dir.', { category: 'defense' }),
    ],
  },
]
