/**
 * Kontaktbogen der Paar-Posen: node scripts/poses.mjs <datei.png> [gi|nogi] name[:yaw[:pitch[:radius]]] ...
 * Ohne Namen: alle Posen (ohne die getauschten). Gibt auch die tiefste Durchdringung je Pose aus.
 */
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { chromium } from 'playwright'

const [out, mode = 'gi', ...wanted] = process.argv.slice(2)
const W = Number(process.env.W ?? 460), H = Number(process.env.H ?? 340), COLS = Number(process.env.COLS ?? 4)
mkdirSync(dirname(out), { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })
const page = await browser.newPage({ viewport: { width: W, height: H } })
page.on('pageerror', (e) => console.log('FEHLER', e.message))
await page.addInitScript((mode) => localStorage.setItem('bjj-keller.settings.v1', JSON.stringify({ view: 'third', mode, quality: 'medium', belt: 'blue' })), mode)
await page.goto(process.env.URL ?? 'http://localhost:5173/?debug=1')
await page.waitForFunction('window.__bjj', null, { timeout: 30000 })
const names = wanted.length ? wanted : await page.evaluate(() => Object.keys(window.__bjj.poses).filter((k) => !k.endsWith('~')))
const sheet = await page.evaluate(async ([names, W, H, COLS]) => {
  const g = window.__bjj
  g.setPlaying(true); g.paused = true
  const c = document.createElement('canvas')
  c.width = W * COLS; c.height = H * Math.ceil(names.length / COLS)
  const x = c.getContext('2d'), report = []
  names.forEach((spec, i) => {
    const [name, yaw = '62', pitch = '0.42', radius = '2.5'] = spec.split(':')
    if (!g.poses[name]) { report.push(`${name}: fehlt`); return }
    g.match.place(g.poses[name], true)
    for (let k = 0; k < 4; k++) g.match.update(1 / 60, 0, 0)
    g.shot(g.match.heading + (Number(yaw) * Math.PI) / 180, Number(pitch), Number(radius))
    x.drawImage(g.renderer.domElement, (i % COLS) * W, Math.floor(i / COLS) * H, W, H)
    x.fillStyle = '#fff'; x.font = '18px sans-serif'
    x.fillText(name, (i % COLS) * W + 8, Math.floor(i / COLS) * H + 22)
    const d = g.deepest()
    report.push(`${name}: ${(d.depth * 100).toFixed(1)} cm (${d.i}/${d.j})`)
  })
  return { url: c.toDataURL('image/jpeg', 0.88), report }
}, [names, W, H, COLS])
const { writeFileSync } = await import('node:fs')
writeFileSync(out, Buffer.from(sheet.url.split(',')[1], 'base64'))
if (process.env.REPORT) console.log(sheet.report.join('\n'))
await browser.close()
