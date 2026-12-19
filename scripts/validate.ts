/** Prüft den Positionsgraphen. Läuft vor jedem Build (npm run validate). */
import { actionsFor, poseFor, START_STATE, states } from '../src/data/graph.ts'
import { poses } from '../src/data/poses.ts'
import type { GiMode } from '../src/data/types.ts'

const errors: string[] = []
const all = Object.values(states)
const locked = new Set<string>()

for (const mode of ['gi', 'nogi'] as GiMode[]) {
  for (const s of all) {
    const where = `${s.id} (${mode})`
    const actions = actionsFor(s, mode)
    const open = actions.filter((a) => !a.phase)
    if (actions.length > 4) errors.push(`${where}: ${actions.length} Aktionen, erlaubt sind 4`)
    if (open.length === 0) errors.push(`${where}: Sackgasse, keine spielbare Aktion`)
    if (new Set(actions.map((a) => a.id)).size !== actions.length) errors.push(`${where}: doppelte Aktion`)
    if (!poses[poseFor(s, mode)]) errors.push(`${where}: Pose "${poseFor(s, mode)}" fehlt`)
    for (const a of actions) {
      if (!a.label || !a.hint || !a.info) errors.push(`${where}/${a.id}: Beschriftung unvollständig`)
      if (a.label.length > 18) errors.push(`${where}/${a.id}: Begriff zu lang für die Taste`)
      if (a.hint.length > 24) errors.push(`${where}/${a.id}: Erklärung zu lang für die Taste`)
      if (a.duration < 0.3 || a.duration > 1.2) errors.push(`${where}/${a.id}: Dauer außerhalb 0,3 bis 1,2 s`)
      if (a.via && !poses[a.via]) errors.push(`${where}/${a.id}: Zwischenpose "${a.via}" fehlt`)
      if (a.phase) locked.add(a.id)
      else if (!states[a.to]) errors.push(`${where}/${a.id}: Ziel "${a.to}" existiert nicht`)
    }
  }

  // Erreichbarkeit vom Start und Rückweg zum Start
  const reach = (from: string): Set<string> => {
    const seen = new Set([from])
    const queue = [from]
    while (queue.length) {
      const s = states[queue.pop()!]
      for (const a of actionsFor(s, mode)) {
        if (!a.phase && states[a.to] && !seen.has(a.to)) { seen.add(a.to); queue.push(a.to) }
      }
    }
    return seen
  }
  const fromStart = reach(START_STATE)
  for (const s of all) {
    if (!fromStart.has(s.id)) errors.push(`${s.id} (${mode}): nicht erreichbar`)
    if (!reach(s.id).has(START_STATE)) errors.push(`${s.id} (${mode}): kein Weg zurück zum Start`)
  }
}

if (errors.length) {
  console.error(`Validator: ${errors.length} Fehler\n- ${errors.join('\n- ')}`)
  process.exit(1)
}
console.log(`Validator OK: ${all.length} Teilzustände, ${all.reduce((n, s) => n + s.actions.length, 0)} Aktionen, davon ${locked.size} verschiedene für spätere Phasen.`)
