import type { Settings } from '../core/settings.ts'
import { belts } from '../data/config.ts'

type Option = [value: string, label: string]

interface Row { key: keyof Settings; title: string; options: Option[] }

const rows: Row[] = [
  { key: 'view', title: 'Kamera', options: [['third', '3rd Person'], ['first', '1st Person']] },
  { key: 'mode', title: 'Modus', options: [['gi', 'Gi'], ['nogi', 'No-Gi']] },
  { key: 'tempo', title: 'Tempo', options: [['0.5', '0,5×'], ['0.75', '0,75×'], ['1', '1×'], ['1.25', '1,25×'], ['1.5', '1,5×']] },
  { key: 'quality', title: 'Grafik', options: [['low', 'Niedrig'], ['medium', 'Mittel'], ['high', 'Hoch']] },
  { key: 'showFps', title: 'Bildrate anzeigen', options: [['false', 'Aus'], ['true', 'An']] },
]

export class Menu {
  onStart: () => void = () => {}
  onSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void = () => {}

  private readonly root = document.querySelector<HTMLElement>('#menu')!
  private readonly settings: Settings
  private readonly start: HTMLButtonElement

  constructor(settings: Settings) {
    this.settings = settings
    this.start = this.root.querySelector<HTMLButtonElement>('#start')!
    this.start.addEventListener('click', () => this.onStart())

    const beltBox = this.root.querySelector('#belts')!
    for (const b of belts) {
      const el = document.createElement('button')
      el.className = 'belt'
      el.dataset.value = b.id
      el.style.setProperty('--belt', b.color)
      el.innerHTML = '<i></i><span></span>'
      el.querySelector('span')!.textContent = b.name
      el.addEventListener('click', () => { this.onSetting('belt', b.id); this.sync() })
      beltBox.append(el)
    }

    const box = this.root.querySelector('#rows')!
    for (const r of rows) {
      const row = document.createElement('div')
      row.className = 'row'
      const t = document.createElement('span')
      t.textContent = r.title
      const seg = document.createElement('div')
      seg.className = 'seg'
      seg.dataset.key = r.key
      for (const [value, label] of r.options) {
        const el = document.createElement('button')
        el.textContent = label
        el.dataset.value = value
        el.addEventListener('click', () => {
          const old = this.settings[r.key]
          const v = typeof old === 'number' ? Number(value) : typeof old === 'boolean' ? value === 'true' : value
          this.onSetting(r.key, v as never)
          this.sync()
        })
        seg.append(el)
      }
      row.append(t, seg)
      box.append(row)
    }
    this.sync()
  }

  /** Auswahl aus den Einstellungen übernehmen */
  sync(): void {
    const mark = (el: HTMLElement, on: boolean): void => { el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)) }
    for (const el of this.root.querySelectorAll<HTMLElement>('.belt')) mark(el, el.dataset.value === this.settings.belt)
    for (const seg of this.root.querySelectorAll<HTMLElement>('.seg')) {
      const value = String(this.settings[seg.dataset.key as keyof Settings])
      for (const el of seg.children) mark(el as HTMLElement, (el as HTMLElement).dataset.value === value)
    }
  }

  show(on: boolean, running = false): void {
    this.root.classList.toggle('hidden', !on)
    this.start.querySelector('b')!.textContent = running ? 'Weiter' : 'Freies Rollen'
    this.start.querySelector('span')!.textContent = running ? 'Zurück auf die Matte' : 'Start im Stand'
    if (on) this.sync()
  }
}
