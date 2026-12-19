import type { FighterPose, PairPose } from '../data/types.ts'
import type { Match } from '../game/Match.ts'
import { button, h } from './dom.ts'

/** Nur mit ?debug=1: Pose wählen, Gelenke mit Reglern stellen, als JSON kopieren */
export class PoseEditor {
  private readonly box = h('aside')
  private who: 'player' | 'opponent' = 'player'
  private part = 'pelvis'
  private work: PairPose
  private name: string
  private readonly match: Match
  private readonly poses: Record<string, PairPose>

  constructor(match: Match, poses: Record<string, PairPose>) {
    this.match = match; this.poses = poses
    this.name = Object.keys(poses)[0]
    this.work = structuredClone(poses[this.name])
    this.box.id = 'editor'
    this.box.dataset.scroll = ''
    const toggle = button('editor-toggle', 'Posen', () => {
      this.box.classList.toggle('open')
      if (this.box.classList.contains('open')) { this.name = this.current(); this.load() }
    })
    document.body.append(toggle, this.box)
  }

  private current(): string { return Object.keys(this.poses).find((k) => k === this.match.state.pose) ?? this.name }
  private load(): void { this.work = structuredClone(this.poses[this.name]); this.apply(); this.draw() }
  private apply(): void { this.match.place(this.work, !['neutral', 'shot'].includes(this.name)) }

  private select(list: string[], now: string, pick: (v: string) => void): HTMLSelectElement {
    const s = h('select')
    for (const v of list) { const o = h('option', '', v); o.value = v; o.selected = v === now; s.append(o) }
    s.addEventListener('change', () => pick(s.value))
    return s
  }

  private draw(): void {
    const f: FighterPose = this.work[this.who]
    const parts: Record<string, number[]> = {
      root: f.root, pelvis: f.pelvis, pelvisRot: f.pelvisRot, spine: f.spine, neck: f.neck,
      handL: f.hands.L.at, handR: f.hands.R.at, elbowL: f.hands.L.pole, elbowR: f.hands.R.pole, footL: f.feet.L.at, footR: f.feet.R.at,
    }
    if (f.feet.L.knee) parts.kneeL = f.feet.L.knee
    if (f.feet.R.knee) parts.kneeR = f.feet.R.knee
    if (!parts[this.part]) this.part = 'pelvis'
    const values = parts[this.part], angle = ['pelvisRot', 'spine', 'neck'].includes(this.part)
    const sliders = values.map((v, i) => {
      const row = h('label'), out = h('output', '', v.toFixed(angle ? 0 : 2)), range = h('input')
      const deg = angle || (this.part === 'root' && i === 2)
      range.type = 'range'; range.min = deg ? '-180' : '-1.5'; range.max = deg ? '180' : '1.5'; range.step = deg ? '1' : '0.01'; range.value = String(v)
      range.addEventListener('input', () => { values[i] = Number(range.value); out.textContent = range.value; this.apply() })
      row.append(h('span', '', (angle ? ['vor', 'drehen', 'seitlich', 'rollen'] : this.part === 'root' ? ['x', 'z', 'Drehung'] : ['x', 'y', 'z'])[i]), range, out)
      return row
    })
    const text = h('textarea')
    text.readOnly = true
    this.box.replaceChildren(
      this.select(Object.keys(this.poses), this.name, (v) => { this.name = v; this.load() }),
      this.select(['player', 'opponent'], this.who, (v) => { this.who = v as 'player'; this.draw() }),
      this.select(Object.keys(parts), this.part, (v) => { this.part = v; this.draw() }),
      ...sliders,
      button('', 'JSON zeigen und kopieren', () => {
        text.value = JSON.stringify({ [this.name]: this.work }, null, 1)
        navigator.clipboard?.writeText(text.value).catch(() => { text.select() })
      }),
      button('', 'Zurücksetzen', () => this.load()), text,
    )
  }
}
