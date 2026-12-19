/** Macht Bildschirmfotos aus dem laufenden Spiel: node scripts/shoot.mjs <ordner> <name:zustand:ansicht:modus[:yaw[:pitch[:radius]]]> ... */
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const [out, ...shots] = process.argv.slice(2)
const url = process.env.URL ?? 'http://localhost:5173/?debug=1'
const size = { width: Number(process.env.W ?? 1194), height: Number(process.env.H ?? 834) }
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })
const run = async (shot) => {
  const [name, state, view = 'third', mode = 'gi', yaw, pitch, radius] = shot.split(':')
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1, hasTouch: true })
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${name}] ${m.type()}: ${m.text().slice(0, 400)}`) })
  page.on('pageerror', (e) => console.log(`[${name}] FEHLER: ${e.message}`))
  await page.addInitScript(([view, mode]) => localStorage.setItem('bjj-keller.settings.v1', JSON.stringify({ view, mode, quality: 'high', belt: 'blue' })), [view, mode])
  await page.goto(url)
  await page.waitForFunction('window.__bjj', null, { timeout: 30000 })
  if (state !== 'menu') {
    await page.evaluate(([state, yaw, pitch, radius]) => {
      const g = window.__bjj
      g.setPlaying(true)
      g.match.jump(state)
      if (yaw) { g.rig.lastDrag = 1e9; g.rig.yaw = g.match.heading + (Number(yaw) * Math.PI) / 180; g.rig.fresh = true }
      if (pitch) g.rig.pitch = Number(pitch)
      if (radius) g.rig.radius = Number(radius)
    }, [state, yaw, pitch, radius])
  }
  await page.waitForTimeout(1600)
  await page.screenshot({ path: `${out}/${name}.png` })
  const info = await page.evaluate(() => ({ boot: Math.round(window.__bjj.bootMs), fps: document.querySelector('#fps').textContent.replaceAll('\n', ' | '), gpu: (() => { const gl = window.__bjj.renderer.getContext(); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?' })() }))
  console.log(name, JSON.stringify(info))
  await page.close()
}
// Zu dritt gleichzeitig, mehr würde die Grafikkarte nur ausbremsen
const queue = [...shots]
await Promise.all([0, 1, 2].map(async () => { while (queue.length) await run(queue.shift()) }))
await browser.close()