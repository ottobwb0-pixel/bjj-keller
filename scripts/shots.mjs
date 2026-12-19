/** Bildschirmfotos der wichtigsten Ansichten nach artifacts/: node scripts/shots.mjs [name ...] (Dev-Server muss laufen) */
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const only = process.argv.slice(2)
mkdirSync('artifacts', { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })
const shots = {
  career: [],
  career2: ['document.querySelector("#page").scrollTop = 620', 200],
  training: ['document.querySelector("[data-page=training]").click()', 100],
  library: ['document.querySelector("[data-page=library]").click()', 100],
  settings: ['document.querySelector("[data-page=settings]").click()', 100],
  drill: ['__bjj.play({ kind: "drill", technique: "triangle" })', 1200],
  drill2: ['__bjj.play({ kind: "drill", technique: "triangle" })', 4200],
  fight: ['__bjj.play({ kind: "fight", tournament: 0, fight: 0 })', 900],
  puller: ['__bjj.play({ kind: "fight", tournament: 0, fight: 1 })', 4800],
  block: ['__bjj.play({ kind: "fight", tournament: 0, fight: 0 }); __bjj.match.jump("cgt.inside"); for (const a of __bjj.match.actions) if (a.counters?.length) __bjj.match.rival.plan.set(a.id, a.counters[0])', 400, '__bjj.match.rival.opened.clear(); __bjj.match.perform(__bjj.match.actions.find((a) => a.counters?.length))', 260],
  result: ['__bjj.play({ kind: "fight", tournament: 0, fight: 0 }); __bjj.session.points = 4; __bjj.session.tapped = true; __bjj.session.decide()', 600],
  fpMount: ['__bjj.setPlaying(true); document.querySelector("#camera").click(); __bjj.match.jump("mb.flat")', 1200],
  fpMT: ['__bjj.setPlaying(true); document.querySelector("#camera").click(); __bjj.match.jump("mt.low")', 1200],
  fpTurtle: ['__bjj.setPlaying(true); document.querySelector("#camera").click(); __bjj.match.jump("tt.base")', 1200],
  fpTop: ['__bjj.setPlaying(true); document.querySelector("#camera").click(); __bjj.match.jump("cgt.inside")', 1200],
  fpSide: ['__bjj.setPlaying(true); document.querySelector("#camera").click(); __bjj.match.jump("st.base")', 1200],
  fpBack: ['__bjj.setPlaying(true); document.querySelector("#camera").click(); __bjj.match.jump("bb.held")', 1200],
  tap: ['__bjj.play({ kind: "drill", technique: "rnc" }); __bjj.match.rival.level = 0; __bjj.match.reset()', 900, 'const i = setInterval(() => { const a = __bjj.match.actions.find((x) => x.id === __bjj.session.nextAction()); if (a && !__bjj.match.busy) __bjj.match.perform(a); if (document.querySelector("#banner.technique.show")) clearInterval(i) }, 60)', 5200],
  first: ['document.querySelector("#camera").click(); __bjj.play({ kind: "drill", technique: "triangle" }); __bjj.rig.setView("first")', 1500],
}
await Promise.all(Object.entries(shots).filter(([n]) => !only.length || only.includes(n)).map(async ([name, steps]) => {
  const page = await browser.newPage({ viewport: { width: 1194, height: 834 }, hasTouch: true })
  page.on('pageerror', (e) => console.log(name, 'FEHLER', e.message))
  page.on('console', (m) => { if (m.type() === 'error') console.log(name, m.text()) })
  await page.goto(process.env.URL ?? 'http://localhost:5173/?debug=1')
  await page.waitForFunction('window.__bjj', null, { timeout: 60000 })
  await page.waitForTimeout(1500)
  for (const s of steps) if (typeof s === 'number') await page.waitForTimeout(s); else await page.evaluate(`(() => { ${s} })()`)
  await page.screenshot({ path: `artifacts/ui-${name}.jpg`, type: 'jpeg', quality: 80 })
  await page.close()
}))
await browser.close()
