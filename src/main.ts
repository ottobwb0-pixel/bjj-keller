import { ACESFilmicToneMapping, WebGLRenderer } from 'three'
import { Input } from './core/Input.ts'
import { loadSettings, saveSettings, type Settings } from './core/settings.ts'
import { belts, qualityLevels } from './data/config.ts'
import { states } from './data/graph.ts'
import { Fighter } from './figures/Fighter.ts'
import { CameraRig } from './game/CameraRig.ts'
import { Match } from './game/Match.ts'
import { Cellar } from './scene/Cellar.ts'
import { Hud } from './ui/Hud.ts'
import { icon } from './ui/icons.ts'
import { Menu } from './ui/Menu.ts'

const debug = new URLSearchParams(location.search).has('debug')
const settings = loadSettings()
const $ = <T extends HTMLElement>(sel: string): T => document.querySelector<T>(sel)!
const nextFrame = (): Promise<void> => new Promise((r) => setTimeout(r, 16))

async function boot(): Promise<void> {
  const t0 = performance.now()
  await nextFrame()
  const canvas = $<HTMLCanvasElement>('#view')
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12

  const cellar = new Cellar()
  await nextFrame()
  const player = new Fighter({
    gi: { skin: '#c48a68', hair: '#2b1c14', cloth: '#cfcabd', trim: '#e2dccf', shorts: '#222222' },
    nogi: { skin: '#c48a68', hair: '#2b1c14', cloth: '#d9d4c8', trim: '#6d2a26', shorts: '#26242a' },
  }, settings.mode)
  await nextFrame()
  const opponent = new Fighter({
    gi: { skin: '#a56f4e', hair: '#120e0c', cloth: '#1f3157', trim: '#2a4070', shorts: '#222222' },
    nogi: { skin: '#a56f4e', hair: '#120e0c', cloth: '#23396a', trim: '#16203a', shorts: '#191b22' },
  }, settings.mode)
  player.setBelt('#e9e4d8')
  cellar.scene.add(player.group, opponent.group)

  const rig = new CameraRig()
  const hud = new Hud()
  const match = new Match(player, opponent, settings.mode)
  const input = new Input(canvas, $('#stick'))
  const menu = new Menu(settings)
  const fpsBox = $('#fps')
  let playing = false, started = false
  let pixelRatio = 1, scaleDown = 1

  const resize = (): void => {
    pixelRatio = Math.min(devicePixelRatio || 1, qualityLevels[settings.quality].pixelRatio) * scaleDown
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(innerWidth, innerHeight, false)
    rig.resize(innerWidth, innerHeight)
  }
  const applyView = (): void => {
    rig.setView(settings.view)
    player.hideHead(settings.view === 'first' && !rig.showcase)
  }
  const apply = (key: keyof Settings): void => {
    if (key === 'view') applyView()
    if (key === 'belt') opponent.setBelt((belts.find((b) => b.id === settings.belt) ?? belts[1]).color)
    if (key === 'mode') match.setMode(settings.mode)
    if (key === 'tempo') match.tempo = settings.tempo
    if (key === 'quality') { scaleDown = 1; cellar.setQuality(settings.quality, renderer); resize() }
    if (key === 'showFps') fpsBox.hidden = !(settings.showFps || debug)
  }
  const setPlaying = (on: boolean): void => {
    playing = on
    if (on) started = true
    input.release()
    input.enabled = on
    rig.showcase = !on
    applyView()
    hud.show(on)
    menu.show(!on, started)
  }

  match.onChange = (state, actions, action) => { hud.setState(state, actions, !action); hud.setBusy(true) }
  match.onReady = () => hud.setBusy(false)
  match.onLocked = (a) => hud.say(`${a.label} kommt in Phase ${a.phase}.`)
  hud.onAction = (a) => match.perform(a)
  menu.onStart = () => setPlaying(true)
  menu.onSetting = (key, value) => {
    settings[key] = value
    saveSettings(settings)
    apply(key)
  }
  input.onDrag = (dx, dy) => rig.drag(dx, dy)
  input.onZoom = (f) => rig.zoom(f)
  input.onDoubleTap = () => rig.recenter()
  const switchView = (): void => {
    settings.view = settings.view === 'third' ? 'first' : 'third'
    saveSettings(settings)
    applyView()
    hud.say(settings.view === 'third' ? '3rd Person' : '1st Person')
  }
  input.onKey = (code) => {
    if (!playing) return
    if (code === 'Escape') setPlaying(false)
    else if (code === 'KeyC') switchView()
    else if (/^Digit[1-4]$/.test(code)) hud.press(Number(code[5]) - 1)
  }
  $('#pause').innerHTML = icon('pause')
  $('#camera').innerHTML = icon('camera')
  $('#pause').addEventListener('click', () => setPlaying(false))
  $('#camera').addEventListener('click', switchView)
  addEventListener('resize', resize)

  for (const k of Object.keys(settings) as (keyof Settings)[]) if (k !== 'mode') apply(k)
  match.reset()

  let last = performance.now(), frames = 0, windowStart = last, slow = 0
  const tick = (now: number): void => {
    requestAnimationFrame(tick)
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now

    // Joystick relativ zur Kamera
    const s = input.read()
    const h = rig.heading
    const wx = Math.sin(h) * s.y - Math.cos(h) * s.x, wz = Math.cos(h) * s.y + Math.sin(h) * s.x
    match.update(dt, wx, wz)
    rig.update(dt, player, opponent, match.heading)
    cellar.update(now / 1000, rig.camera, pixelRatio)
    renderer.render(cellar.scene, rig.camera)

    frames++
    if (now - windowStart >= 1000) {
      const fps = (frames * 1000) / (now - windowStart)
      if (!fpsBox.hidden) {
        const i = renderer.info.render
        fpsBox.textContent = `${Math.round(fps)} fps${debug ? `\n${i.calls} Draws\n${Math.round(i.triangles / 1000)}k Dreiecke\nDPR ${pixelRatio.toFixed(2)}` : ''}`
      }
      // Bleibt es länger ruckelig, sinkt nur die Auflösung, nicht die Bedienung
      slow = fps < 48 && now - windowStart < 1500 ? slow + 1 : 0
      if (slow >= 3 && scaleDown > 0.6 && !debug) { scaleDown *= 0.85; slow = 0; resize() }
      frames = 0
      windowStart = now
    }
  }
  requestAnimationFrame(tick)
  menu.show(true)
  $('#loading').classList.add('done')

  if (debug) {
    Object.assign(window, { __bjj: { match, rig, player, opponent, renderer, cellar, states, setPlaying, bootMs: performance.now() - t0 } })
  }
}

boot().catch((err: unknown) => {
  console.error(err)
  $('#loading').classList.remove('done')
  $('#loading p').textContent = 'Das Spiel konnte nicht starten. Schließ die App und öffne sie noch einmal.'
})

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch((e: unknown) => console.warn('Offline-Start nicht verfügbar', e)) })
}
