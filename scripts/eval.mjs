/** Führt einen Ausdruck im laufenden Spiel aus: node scripts/eval.mjs "<js>" */
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })
const page = await browser.newPage({ viewport: { width: 1194, height: 834 }, hasTouch: true })
page.on('pageerror', (e) => console.log('FEHLER', e.message))
page.on('console', (m) => { if (m.type() === 'error') console.log('console:', m.text()) })
await page.goto(process.env.URL ?? 'http://localhost:5173/?debug=1')
await page.waitForFunction('window.__bjj', null, { timeout: 30000 })
const r = await page.evaluate(process.argv[2])
console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1))
await browser.close()
