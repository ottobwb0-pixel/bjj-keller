import { ACESFilmicToneMapping, WebGLRenderer } from 'three'
import { Input } from './core/Input.ts'
import { Progress } from './core/progress.ts'
import { loadSettings, saveSettings, type Settings } from './core/settings.ts'
import { Sound } from './core/Sound.ts'
import { belts, qualityLevels } from './data/config.ts'
import { actionsFor, states } from './data/graph.ts'
import { poses } from './data/poses.ts'
import { deepest } from './figures/contact.ts'
import { Fighter } from './figures/Fighter.ts'
import { CameraRig } from './game/CameraRig.ts'
import { Match } from './game/Match.ts'
import { Session, type Plan, type Result } from './game/Session.ts'
import { Cellar } from './scene/Cellar.ts'
import { Hud } from './ui/Hud.ts'
import { icon } from './ui/icons.ts'
import { Menu } from './ui/Menu.ts'
import { PoseEditor } from './ui/PoseEditor.ts'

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
  cellar.scene.add(player.group, opponent.group)

  const rig = new CameraRig()
  const hud = new Hud()
  const match = new Match(player, opponent, settings.mode)
  const input = new Input(canvas, $('#stick'))
  const progress = new Progress()
  const sound = new Sound()
  const session = new Session(match, hud, sound, progress, settings)
  const menu = new Menu(settings, progress)
  const fpsBox = $('#fps')
  let playing = false, started = false
  let result: Result | null = null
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
    if (key === 'mode' && match.mode !== settings.mode) { match.setMode(settings.mode); started = false; menu.ended() }
    if (key === 'atmo') sound.setAtmo(settings.atmo)
    if (key === 'effects') sound.setEffects(settings.effects)
    if (key === 'tempo') match.tempo = settings.tempo
    if (key === 'quality') { scaleDown = 1; cellar.setQuality(settings.quality, renderer); resize() }
    if (key === 'showFps') fpsBox.hidden = !(settings.showFps || debug)
  }
  const setPlaying = (on: boolean): void => {
    if (!on && result) return
    playing = on
    if (on) started = true
    input.release()
    input.enabled = on
    rig.showcase = !on
    applyView()
    hud.show(on)
    menu.show(!on, started)
  }

  const play = (plan: Plan): void => {
    result = null
    hud.showResult(null)
    hud.lock(false)
    setPlaying(true)
    session.start(plan)
  }
  session.onLook = (mine, his) => { player.setBelt(belts[Math.max(1, mine)].color); opponent.setBelt(belts[his].color) }
  session.onResult = (r) => { result = r; started = false; input.release(); input.enabled = false; hud.showResult(r) }
  hud.onResultButton = (i) => {
    const to = result?.buttons[i]?.plan
    if (!to) return
    if (to !== 'menu') { play(to); return }
    result = null
    hud.showResult(null)
    menu.goto(session.plan.kind === 'drill' && !session.plan.career ? 'library' : 'career')
    setPlaying(false)
  }
  hud.onAction = (a) => match.perform(a)
  menu.onPlay = play
  menu.onContinue = () => setPlaying(true)
  menu.onGi = () => player.setGi(progress.gi.id === 'white' ? null : progress.gi.cloth)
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

  for (const k of Object.keys(settings) as (keyof Settings)[]) apply(k)
  menu.onGi()
  session.onLook(progress.belt, Math.max(0, belts.findIndex((b) => b.id === settings.belt)))
  match.reset()

  let last = performance.now(), frames = 0, windowStart = last, slow = 0
  const tick = (now: number): void => {
    requestAnimationFrame(tick)
    if (debug && (window as unknown as { __bjj?: { paused?: boolean } }).__bjj?.paused) { last = now; return }
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now

    // Joystick relativ zur Kamera
    const s = input.read()
    const h = rig.heading
    const wx = Math.sin(h) * s.y - Math.cos(h) * s.x, wz = Math.cos(h) * s.y + Math.sin(h) * s.x
    // In der Pause steht der Kampf still
    match.update(playing || !started ? dt : 0, wx, wz)
    if (playing) session.update(dt * match.tempo)
    sound.update()
    rig.update(dt, player, opponent, match.heading, match.grounded)
    player.hideHead(settings.view === 'first' && !rig.showcase && !rig.outside)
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
    const shot = (yaw: number, pitch: number, radius: number): void => {
      rig.pose(yaw, pitch, radius)
      rig.update(0, player, opponent, match.heading)
      cellar.update(1, rig.camera, pixelRatio)
      renderer.render(cellar.scene, rig.camera)
    }
    new PoseEditor(match, poses)
    Object.assign(window, { __bjj: { poses, session, hud, progress, play, actionsFor, shot, deepest: () => deepest(player.body, opponent.body), paused: false, match, rig, player, opponent, renderer, cellar, states, setPlaying, bootMs: performance.now() - t0 } })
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
