/** Bildfolge einer Aktionskette: node scripts/sequence.mjs <ordner> <name> <startzustand> <modus> <yaw> <aktionsplatz,...> */
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
const [out, ...jobs] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })
await Promise.all(jobs.map(async (job) => {
  const [name, state, mode, yaw, action] = job.split(':')
  const page = await browser.newPage({ viewport: { width: 560, height: 400 } })
  page.on('pageerror', (e) => console.log(`[${name}] FEHLER: ${e.message}`))
  await page.addInitScript((mode) => localStorage.setItem('bjj-keller.settings.v1', JSON.stringify({ view: 'third', mode, quality: 'low', belt: 'blue' })), mode)
  await page.goto('http://localhost:5173/?debug=1')
  await page.waitForFunction('window.__bjj')
  const frames = await page.evaluate(async ([state, yaw, action]) => {
    const g = window.__bjj, { match, rig, renderer, cellar, player, opponent } = g
    g.setPlaying(true)
    match.jump(state)
    // Simulation von Hand in festen Schritten laufen lassen, unabhängig von der Bildrate
    const real = match.update.bind(match)
    match.update = () => {}
    rig.lastDrag = 1e9; rig.radius = 2.3; rig.pitch = 0.22
    rig.yaw = match.heading + (Number(yaw) * Math.PI) / 180; rig.fresh = true
    for (let i = 0; i < 40; i++) real(1 / 60, 0, 0)
    const a = Object.values(g.states).flatMap((s) => s.actions).find((x) => x.id === action)
    match.perform(a)
    const shots = []
    const total = Math.round((a.duration + 0.25) * 60)
    for (let i = 0; i <= total; i++) {
      if (i % Math.round(total / 7) === 0) {
        rig.fresh = true; rig.update(0, player, opponent, match.heading)
        renderer.render(cellar.scene, rig.camera)
        shots.push(renderer.domElement.toDataURL('image/jpeg', 0.85))
      }
      real(1 / 60, 0, 0)
    }
    const strip = document.createElement('canvas')
    strip.width = 560 * 4; strip.height = 800
    const c = strip.getContext('2d')
    await Promise.all(shots.slice(0, 8).map((src, i) => new Promise((r) => { const im = new Image(); im.onload = () => { c.drawImage(im, (i % 4) * 560, Math.floor(i / 4) * 400, 560, 400); r() }; im.src = src })))
    return strip.toDataURL('image/jpeg', 0.85)
  }, [state, yaw, action])
  const { writeFileSync } = await import('node:fs')
  writeFileSync(`${out}/${name}.jpg`, Buffer.from(frames.split(',')[1], 'base64'))
  console.log(name, 'ok')
}))
await browser.close()