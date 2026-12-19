import type { ActionDef, StateDef } from './types.ts'

const pullGuard: ActionDef = {
  id: 'pull-guard', label: 'Pull Guard', hint: 'In die Guard ziehen',
  info: 'Du setzt dich kontrolliert ab und nimmst den Gegner zwischen deine Beine. Führt in die Closed Guard unten.',
  category: 'move', icon: 'pull', to: 'closed-guard-bottom.upright', duration: 1, phase: 2,
}
const ouchi: ActionDef = {
  id: 'ouchi-gari', label: 'Ouchi Gari', hint: 'Bein innen sicheln',
  info: 'Große Innensichel: Dein Bein sichelt sein Standbein von innen, während du ihn nach hinten drückst.',
  category: 'move', icon: 'sweepLeg', to: 'closed-guard-top.inside', duration: 1, phase: 2,
}
const goBehind: ActionDef = {
  id: 'go-behind', label: 'Go Behind', hint: 'Hinter ihn gehen',
  info: 'Du gehst unter seinem Arm durch nach hinten und schließt die Hände um seine Hüfte.',
  category: 'move', icon: 'around', to: 'stand.back', duration: 1.1, via: 'go-behind-mid', circle: true,
}
const levelChange: ActionDef = {
  id: 'level-change', label: 'Level Change', hint: 'Hüfte tief, Kopf hoch',
  info: 'Du senkst die Hüfte mit geradem Rücken. Erst dadurch kommst du an seine Beine.',
  category: 'move', icon: 'down', to: 'stand.shot', duration: 0.45,
}

/** Stand, nach Abschnitt 6 der SPEC. Takedowns folgen mit ihren Zielpositionen. */
export const standStates: StateDef[] = [
  {
    id: 'stand.neutral', position: 'Stand', name: 'Neutral', pose: 'neutral', movement: 'free',
    actions: [
      {
        id: 'grips-gi', label: 'Grips', hint: 'Kragen + Ärmel', mode: 'gi',
        info: 'Collar and Sleeve: Eine Hand greift seinen Kragen, die andere den Ärmel am Ellbogen. Damit steuerst du Haltung und Abstand.',
        category: 'grip', icon: 'grip', to: 'stand.grips', duration: 0.55,
      },
      {
        id: 'grips-nogi', label: 'Collar Tie', hint: 'Nacken + Handgelenk', mode: 'nogi',
        info: 'Eine Hand liegt am Nacken, die andere kontrolliert sein Handgelenk. Das ersetzt im No-Gi die Stoffgriffe.',
        category: 'grip', icon: 'grip', to: 'stand.grips', duration: 0.55,
      },
      levelChange,
      pullGuard,
    ],
  },
  {
    id: 'stand.grips', position: 'Stand', name: 'Griffe', pose: 'grips-gi', poseNoGi: 'grips-nogi', movement: 'coupled',
    actions: [
      {
        id: 'kuzushi', label: 'Kuzushi', hint: 'Gleichgewicht brechen',
        info: 'Du ziehst ihn nach vorne auf die Zehen. Erst wenn er nicht mehr stabil steht, klappen Würfe.',
        category: 'move', icon: 'tilt', to: 'stand.offbalance', duration: 0.5,
      },
      {
        id: 'underhook', label: 'Underhook', hint: 'Arm unter seine Achsel',
        info: 'Dein Arm geht unter seiner Achsel durch bis zum Schulterblatt, die Hüfte kommt nah ran.',
        category: 'grip', icon: 'hook', to: 'stand.clinch', duration: 0.65,
      },
      {
        id: 'snap-down', label: 'Snap Down', hint: 'Kopf nach unten reißen',
        info: 'Du ziehst seinen Kopf ruckartig nach unten. Er stützt sich ab, du landest im Front Headlock.',
        category: 'move', icon: 'snap', to: 'front-headlock.base', duration: 0.6, phase: 4,
      },
      {
        id: 'arm-drag', label: 'Arm Drag', hint: 'Arm vorbeiziehen',
        info: 'Du ziehst seinen Arm quer an dir vorbei und läufst auf der freien Seite hinter ihn.',
        category: 'move', icon: 'drag', to: 'stand.back', duration: 1.1, via: 'arm-drag-mid', circle: true,
      },
    ],
  },
  {
    id: 'stand.offbalance', position: 'Stand', name: 'Aus dem Gleichgewicht', pose: 'offbalance', poseNoGi: 'offbalance-nogi', movement: 'coupled',
    actions: [
      {
        id: 'osoto-gari', label: 'Osoto Gari', hint: 'Bein außen sicheln', mode: 'gi',
        info: 'Große Außensichel: Du stellst dich neben ihn und sichelst sein Standbein von außen weg.',
        category: 'move', icon: 'sweepLeg', to: 'side-control-top.base', duration: 1.1, phase: 4,
      },
      ouchi,
      levelChange,
      pullGuard,
    ],
  },
  {
    id: 'stand.clinch', position: 'Stand', name: 'Clinch mit Underhook', pose: 'clinch', movement: 'coupled',
    actions: [
      {
        id: 'body-lock', label: 'Body Lock', hint: 'Hände um seine Hüfte',
        info: 'Beide Arme schließen sich um seinen unteren Rücken, Brust an Brust. Er kann die Hüfte nicht mehr wegziehen.',
        category: 'grip', icon: 'lock', to: 'stand.bodylock', duration: 0.6,
      },
      goBehind,
      ouchi,
      {
        id: 'release-clinch', label: 'Release', hint: 'Zurück zu den Griffen',
        info: 'Du löst den Underhook und gehst zurück auf Griffdistanz.',
        category: 'defense', icon: 'release', to: 'stand.grips', duration: 0.6,
      },
    ],
  },
  {
    id: 'stand.bodylock', position: 'Stand', name: 'Body Lock', pose: 'bodylock', movement: 'coupled',
    actions: [
      {
        id: 'outside-trip', label: 'Outside Trip', hint: 'Bein außen einhängen',
        info: 'Du hängst dein Bein außen hinter seines und drückst ihn über diese Kante nach hinten.',
        category: 'move', icon: 'sweepLeg', to: 'half-guard-top.knee-shield', duration: 1, phase: 4,
      },
      {
        id: 'lift-turn', label: 'Lift and Turn', hint: 'Anheben und drehen',
        info: 'Du hebst ihn aus den Beinen an, drehst und legst ihn kontrolliert ab.',
        category: 'move', icon: 'lift', to: 'side-control-top.base', duration: 1.2, phase: 4,
      },
      goBehind,
    ],
  },
  {
    id: 'stand.shot', position: 'Stand', name: 'Shot bereit', pose: 'shot', movement: 'free',
    actions: [
      {
        id: 'penetration-step', label: 'Penetration Step', hint: 'Tiefer Schritt rein',
        info: 'Das vordere Knie geht tief zwischen seine Beine, die Schulter kommt an die Hüfte. Einstieg zum Double Leg.',
        category: 'move', icon: 'shot', to: 'stand.double-leg', duration: 0.7, phase: 2,
      },
      {
        id: 'single-leg', label: 'Single Leg', hint: 'Ein Bein greifen',
        info: 'Du greifst ein Bein mit beiden Armen und ziehst es eng an die Brust.',
        category: 'move', icon: 'leg', to: 'stand.single-leg', duration: 0.7, phase: 2,
      },
      {
        id: 'posture-up', label: 'Posture Up', hint: 'Wieder aufrichten',
        info: 'Du kommst aus der tiefen Stellung zurück in den normalen Stand.',
        category: 'defense', icon: 'up', to: 'stand.neutral', duration: 0.4,
      },
    ],
  },
  {
    id: 'stand.back', position: 'Stand', name: 'Hinter dem Gegner', pose: 'back', movement: 'coupled',
    actions: [
      {
        id: 'mat-return', label: 'Mat Return', hint: 'Zurück auf die Matte',
        info: 'Mit Seatbelt-Kontrolle bringst du ihn kontrolliert zu Boden und bleibst am Rücken.',
        category: 'move', icon: 'mat', to: 'back-top.seatbelt', duration: 1.2, phase: 4,
      },
      {
        id: 'hooks-in', label: 'Hooks In', hint: 'Beine einhängen',
        info: 'Beim Fallen hängst du beide Fersen innen an seine Oberschenkel.',
        category: 'grip', icon: 'hook', to: 'back-top.hooks', duration: 1.1, phase: 4,
      },
      {
        id: 'release-back', label: 'Release', hint: 'Loslassen, neu starten',
        info: 'Du löst die Hände. Er dreht sich wieder zu dir.',
        category: 'defense', icon: 'release', to: 'stand.neutral', duration: 0.9,
      },
    ],
  },
]
