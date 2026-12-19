/** Prüft Positionsgraph, Gegnerreaktionen, Techniken und Karriere. Läuft vor jedem Build (npm run validate). */
import { fallback, giColors, tournaments, trainingSpots } from '../src/data/career.ts'
import { belts } from '../src/data/config.ts'
import { actionsFor, poseFor, START_STATE, stateCount, states } from '../src/data/graph.ts'
import { styles } from '../src/data/opponents.ts'
import { poses } from '../src/data/poses.ts'
import { starts } from '../src/data/starts.ts'
import { fitsMode, recognize, stepMatches, techniques } from '../src/data/techniques.ts'
import type { ActionDef, GiMode } from '../src/data/types.ts'

const errors = new Set<string>()
const all = Object.values(states)
const ids = new Set(all.flatMap((s) => s.actions.map((a) => a.id)))
const modes: GiMode[] = ['gi', 'nogi']
const fail = (text: string): void => { errors.add(text) }
if (all.length !== stateCount) fail('Doppelte Teilzustands-Kennung')

for (const mode of modes) {
  for (const s of all) {
    const where = `${s.id} (${mode})`
    const actions = actionsFor(s, mode)
    const always = actions.filter((a) => !a.when)
    if (actions.length > 4) fail(`${where}: ${actions.length} Aktionen, erlaubt sind 4`)
    if (!always.length) fail(`${where}: Sackgasse ohne Merkmal`)
    if (new Set(actions.map((a) => a.id)).size !== actions.length) fail(`${where}: doppelte Aktion`)
    if (new Set(actions.map((a) => a.label)).size !== actions.length) fail(`${where}: zwei Tasten heißen gleich`)
    if (!poses[poseFor(s, mode)]) fail(`${where}: Pose "${poseFor(s, mode)}" fehlt`)

    for (const a of [...actions, ...(s.stick ? [s.stick] : [])]) {
      const at = `${s.id}/${a.id}`
      if (!a.label || !a.hint || !a.info) fail(`${at}: Beschriftung unvollständig`)
      if (a.label.length > 18) fail(`${at}: Begriff zu lang für die Taste (${a.label})`)
      if (a.hint.length > 24) fail(`${at}: Erklärung zu lang für die Taste (${a.hint})`)
      if (a.duration < 0.3 || a.duration > 1.2) fail(`${at}: Dauer außerhalb 0,3 bis 1,2 s`)
      if (a.via && !poses[a.via]) fail(`${at}: Zwischenpose "${a.via}" fehlt`)
      if (a.tap && !poses[a.tap]) fail(`${at}: Endpose "${a.tap}" fehlt`)
      if ((a.kind === 'submission') !== !!a.tap) fail(`${at}: Submission und Endpose passen nicht zusammen`)
      if (!states[a.to]) fail(`${at}: Ziel "${a.to}" existiert nicht`)
      for (const n of a.needs ?? []) if (!ids.has(n)) fail(`${at}: Vorbereitung "${n}" gibt es nicht`)
      // Jede Abwehr öffnet mindestens eine Aktion, die es danach wirklich gibt
      for (const r of a.counters ?? []) {
        const after = states[r.to ?? s.id]
        if (!after) { fail(`${at}: Reaktion führt zu "${r.to}", das gibt es nicht`); continue }
        const open = actionsFor(after, mode).filter((x) => r.opens.includes(x.id) && x.id !== a.id)
        if (!open.length) fail(`${at} (${mode}): "${r.text}" öffnet in ${after.id} nichts`)
        if (r.level < 1 || r.level > 5) fail(`${at}: Reaktion mit falscher Stufe`)
      }
      if (a.counters && !a.counters.some((r) => r.level <= 2)) { /* nur hohe Stufen wehren ab: erlaubt */ }
      if (a.when && !all.some((x) => x.actions.some((y) => y.counters?.some((r) => r.sets?.includes(a.when!))))) fail(`${at}: Merkmal "${a.when}" zeigt der Gegner nie`)
    }
  }

  // Erreichbarkeit über alle Startpositionen und Rückweg zum Stand
  const reach = (from: string[], list: (a: ActionDef) => boolean = () => true): Set<string> => {
    const seen = new Set(from)
    const queue = [...from]
    while (queue.length) {
      for (const a of actionsFor(states[queue.pop()!], mode)) {
        if (!list(a)) continue
        for (const to of [a.to, ...(a.counters ?? []).flatMap((r) => r.to ?? [])]) if (states[to] && !seen.has(to)) { seen.add(to); queue.push(to) }
      }
    }
    return seen
  }
  const fromStarts = reach([START_STATE, ...starts.map((x) => x.id)])
  for (const s of all) {
    const giOnly = /^(dlr|spider|lasso)\.|^cgb\.collar$/.test(s.id)
    if (!fromStarts.has(s.id) && !(mode === 'nogi' && giOnly)) fail(`${s.id} (${mode}): nicht erreichbar`)
    if (!actionsFor(s, mode).length) continue
    // Von überall geht es ohne Glück weiter bis zu einer Submission
    const onward = reach([s.id], (a) => !a.when)
    if (![...onward].some((id) => actionsFor(states[id], mode).some((a) => a.tap))) fail(`${s.id} (${mode}): von hier führt kein Weg zu einer Submission`)
  }

  // Techniken vollständig durchspielen
  for (const x of techniques.filter((q) => fitsMode(q, mode))) {
    let at = x.start
    if (!states[at]) { fail(`Technik ${x.id}: Start "${at}" fehlt`); continue }
    const chain: string[] = []
    for (const step of x.steps) {
      const a = actionsFor(states[at], mode).find((y) => stepMatches(step, y.id))
      if (!a) { fail(`Technik ${x.id} (${mode}): "${step}" gibt es in ${at} nicht`); break }
      chain.push(a.id)
      at = a.to
    }
    if (chain.length === x.steps.length && recognize(chain, mode)?.id !== x.id) fail(`Technik ${x.id} (${mode}): wird als "${recognize(chain, mode)?.id}" erkannt`)
  }
}

if (new Set(techniques.map((x) => x.id)).size !== techniques.length) fail('Doppelte Technik-Kennung')
const finals = new Set(techniques.flatMap((x) => x.steps[x.steps.length - 1].split('|')))
for (const s of all) for (const a of s.actions) if (a.tap && !finals.has(a.id)) fail(`Submission ${a.id} fehlt in der Bibliothek`)
for (const x of Object.values(fallback)) for (const mode of modes) if (!states[x.to] || !actionsFor(states[x.to], mode).some((a) => x.opens.includes(a.id))) fail(`Ausweg ${x.to} ungültig`)
for (const x of starts) if (!states[x.id]) fail(`Startposition ${x.id} fehlt`)
for (const x of styles) if (x.opening && (!states[x.opening.to] || (x.opening.via && !poses[x.opening.via]))) fail(`Gegnertyp ${x.id}: Eröffnung ungültig`)
for (const x of trainingSpots) if (!states[x.start]) fail(`Training ${x.id}: Start fehlt`)
for (const x of tournaments) {
  if (x.gi && !giColors.some((g) => g.id === x.gi)) fail(`Turnier ${x.id}: Gi-Farbe fehlt`)
  for (const q of x.fights) if (!styles.some((z) => z.id === q.style) || !belts[q.level]) fail(`Turnier ${x.id}: Gegner ${q.name} ungültig`)
}

if (errors.size) {
  console.error(`Validator: ${errors.size} Fehler\n- ${[...errors].join('\n- ')}`)
  process.exit(1)
}
const count = all.reduce((n, s) => n + s.actions.length, 0)
console.log(`Validator OK: ${all.length} Teilzustände, ${count} Tastenbelegungen (${ids.size} verschiedene Aktionen), ${techniques.length} Techniken, ${tournaments.length} Turniere.`)
