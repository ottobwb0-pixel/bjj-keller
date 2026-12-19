/**
 * Funktionstest am fertigen Build: npm run build && npm run check
 * Einzelne Prüfungen: node scripts/check.mjs multitouch layout
 * Startet einen eigenen Server und prüft Abnahmekriterien parallel in mehreren Seiten.
 */
import { chromium } from 'playwright'
import { preview } from 'vite'

const only = process.argv.slice(2)
const port = 4199 + (only.length ? 1 + Math.floor(Math.random() * 500) : 0)
const server = await preview({ preview: { port, strictPort: true, host: '127.0.0.1' }, logLevel: 'silent' })
const url = `http://127.0.0.1:${port}/`
const browser = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] })
const results = []
const ok = (name, pass, detail = '') => results.push({ name, pass, detail })

/** Eigener Kontext je Prüfung, damit sich Speicher und Service Worker nicht mischen */
async function open(opts = {}, query = '?debug=1') {
  const ctx = await browser.newContext({ viewport: { width: 1194, height: 834 }, hasTouch: true, ...opts })
  const page = await ctx.newPage()
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()) })
  await page.goto(url + query)
  if (query.includes('debug')) await page.waitForFunction('window.__bjj')
  return { ctx, page }
}
const center = async (page, sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }
const state = (page) => page.evaluate(() => ({ id: window.__bjj.match.state.id, busy: window.__bjj.match.busy }))

const checks = {
  async multitouch() {
    const { ctx, page } = await open()
    await page.locator('#start').tap()
    await page.waitForTimeout(500)
    const cdp = await ctx.newCDPSession(page)
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const pos = () => page.evaluate(() => { const g = window.__bjj.player.ground; return [g.x, g.z] })
    const a = await pos()
    const stick = { x: 130, y: 700, id: 1 }, up = { x: 130, y: 630, id: 1 }
    await touch('touchStart', [stick])
    await touch('touchMove', [up])
    await page.waitForTimeout(350)
    // Zweiter Finger drückt "Grips", während der Joystick gehalten wird
    const b = { ...(await center(page, '.a0')), id: 2 }
    await touch('touchStart', [up, b])
    await page.waitForTimeout(60)
    const during = await page.evaluate(() => [document.querySelector('#stick').classList.contains('active'), document.querySelector('.a0').classList.contains('press')].join())
    // Nur der aufgeführte Finger geht hoch, der Joystick bleibt gehalten
    await touch('touchEnd', [b])
    await page.waitForTimeout(120)
    const held = await page.evaluate(() => document.querySelector('#stick').classList.contains('active'))
    await page.waitForTimeout(900)
    const s = await state(page), c = await pos()
    await touch('touchEnd', [])
    const released = await page.evaluate(() => !document.querySelector('#stick').classList.contains('active'))
    ok('Joystick bewegt die Figur', Math.hypot(c[0] - a[0], c[1] - a[1]) > 0.25, `${Math.hypot(c[0] - a[0], c[1] - a[1]).toFixed(2)} m`)
    ok('Taste und Joystick gleichzeitig', held && released && s.id === 'stand.grips', JSON.stringify({ during, held, released, ...s }))
    const zoom = await page.evaluate(() => [visualViewport.scale, scrollX, scrollY])
    ok('Seite zoomt und scrollt nicht', zoom.join() === '1,0,0', zoom.join())

    // Kamera: drehen, zoomen, Doppeltippen
    const cam = () => page.evaluate(() => ({ yaw: window.__bjj.rig.yaw, r: window.__bjj.rig.radius }))
    const c0 = await cam()
    await touch('touchStart', [{ x: 600, y: 300, id: 3 }]); await touch('touchMove', [{ x: 700, y: 300, id: 3 }]); await touch('touchEnd', [])
    const c1 = await cam()
    await touch('touchStart', [{ x: 550, y: 300, id: 4 }]); await touch('touchStart', [{ x: 550, y: 300, id: 4 }, { x: 650, y: 300, id: 5 }])
    await touch('touchMove', [{ x: 500, y: 300, id: 4 }, { x: 700, y: 300, id: 5 }]); await touch('touchEnd', [])
    const c2 = await cam()
    await page.waitForTimeout(400)
    for (let i = 0; i < 2; i++) { await touch('touchStart', [{ x: 600, y: 250, id: 6 + i }]); await touch('touchEnd', []); await page.waitForTimeout(80) }
    const c3 = await cam()
    ok('Kamera drehen, zoomen, zurücksetzen', Math.abs(c1.yaw - c0.yaw) > 0.3 && c2.r < c1.r - 0.3 && Math.abs(c3.r - 3.05) < 0.01, JSON.stringify([c0.r, c2.r, c3.r].map((n) => +n.toFixed(2))))

    // Langes Drücken zeigt Info und löst nichts aus
    const before = await state(page)
    const k = { ...(await center(page, '.a1')), id: 9 }
    await touch('touchStart', [k]); await page.waitForTimeout(600)
    const info = await page.evaluate(() => document.querySelector('#info').classList.contains('show') && document.querySelector('#info h3').textContent)
    await touch('touchEnd', []); await page.waitForTimeout(100)
    ok('Langes Drücken zeigt nur die Info', info === 'Underhook' && (await state(page)).id === before.id, String(info))
    ok('Keine Fehler in der Konsole', page.errors.length === 0, page.errors.join(' | '))
    await ctx.close()
  },

  async graph() {
    // Alle Aktionen beider Modi abspielen; niemand verlässt die Matte, keine ungültigen Werte
    const { ctx, page } = await open()
    const r = await page.evaluate(() => {
      const { match, states, player, opponent, setPlaying } = window.__bjj
      setPlaying(true)
      const real = match.update.bind(match)
      match.update = () => {}
      let max = 0, bad = 0, played = 0, maxButtons = 0, minGap = 9, reach = 0
      const probe = () => {
        for (const f of [player, opponent]) {
          max = Math.max(max, Math.abs(f.ground.x), Math.abs(f.ground.z))
          for (const b of ['head', 'handL', 'handR', 'footL', 'footR']) { const p = f.bonePos(b); if (![p.x, p.y, p.z].every(Number.isFinite) || p.y < -0.02) bad++; reach = Math.max(reach, Math.abs(p.x), Math.abs(p.z)) }
        }
        minGap = Math.min(minGap, player.bonePos('head').distanceTo(opponent.bonePos('head')))
        maxButtons = Math.max(maxButtons, document.querySelectorAll('.act:not(.empty)').length)
      }
      for (const mode of ['gi', 'nogi']) {
        match.setMode(mode)
        for (const s of Object.values(states)) for (const a of s.actions) {
          if (a.phase || (a.mode && a.mode !== mode)) continue
          match.jump(s.id)
          for (let i = 0; i < 20; i++) real(1 / 60, 0, 0)
          match.perform(a)
          for (let i = 0; i < 100; i++) { real(1 / 60, 0, 0); probe() }
          if (match.state.id !== a.to || match.busy) bad++
          // In alle Ecken laufen
          for (const [x, z] of [[1, 0], [0.7, 0.7], [0, -1], [-1, 0], [-0.7, 0.7]]) for (let i = 0; i < 150; i++) { real(1 / 60, x, z); if (i % 5 === 0) probe() }
          played++
        }
      }
      return { max, bad, played, maxButtons, minGap, reach }
    })
    ok('Alle Aktionen laufen durch', r.bad === 0 && r.played > 15, JSON.stringify({ gespielt: r.played, fehler: r.bad }))
    ok('Standpunkte bleiben auf der Matte', r.max <= 2.16, `${r.max.toFixed(2)} m von der Mitte`)
    ok('Auch Hände, Füße, Köpfe über der Matte', r.reach <= 2.75, `${r.reach.toFixed(2)} m`)
    ok('Höchstens 4 Tasten', r.maxButtons <= 4, String(r.maxButtons))
    ok('Köpfe stoßen nicht zusammen', r.minGap > 0.15, `${r.minGap.toFixed(2)} m Abstand`)
    await ctx.close()
  },

  async settingsAndOffline() {
    const { ctx, page } = await open({}, '')
    await page.waitForFunction(() => document.querySelector('#loading').classList.contains('done'))
    await page.getByText('Purple Belt').tap()
    await page.getByText('No-Gi').tap()
    await page.getByText('1st Person').tap()
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.waitForFunction(async () => (await caches.keys()).length > 0)
    await page.waitForTimeout(500)
    await ctx.setOffline(true)
    await page.reload()
    await page.waitForFunction(() => document.querySelector('#loading').classList.contains('done'), null, { timeout: 15000 })
    const on = await page.evaluate(() => [...document.querySelectorAll('#menu .on')].map((e) => e.textContent))
    ok('Startet offline', true)
    ok('Einstellungen bleiben erhalten', ['Purple Belt', 'No-Gi', '1st Person'].every((t) => on.includes(t)), on.join(', '))
    ok('Keine Debug-Anzeige im Normalbetrieb', await page.evaluate(() => document.querySelector('#fps').hidden && !window.__bjj))
    await ctx.close()
  },

  async layout() {
    for (const [w, h] of [[1024, 768], [1194, 834], [1366, 1024], [1133, 744]]) {
      const { ctx, page } = await open({ viewport: { width: w, height: h } })
      const menuFits = await page.evaluate(() => { const o = document.querySelector('.options'); return o.scrollHeight - o.clientHeight })
      await page.evaluate(() => { window.__bjj.setPlaying(true); window.__bjj.match.jump('stand.grips') })
      await page.waitForTimeout(500)
      const r = await page.evaluate(() => {
        const b = [...document.querySelectorAll('.act')].map((e) => e.getBoundingClientRect())
        let overlap = 0
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (Math.hypot(b[i].x - b[j].x, b[i].y - b[j].y) < b[i].width) overlap++
        const clipped = [...document.querySelectorAll('.lb')].filter((e) => e.scrollWidth > e.parentElement.clientWidth).length
        return { size: Math.round(b[0].width), overlap, clipped, inside: b.every((q) => q.right <= innerWidth && q.bottom <= innerHeight) }
      })
      ok(`Layout ${w}×${h}`, r.size >= 72 && !r.overlap && !r.clipped && r.inside && menuFits <= 0, JSON.stringify({ ...r, menueUeberstand: menuFits }))
      await ctx.close()
    }
  },
}

let failed = false
await Promise.all(Object.entries(checks).filter(([n]) => !only.length || only.includes(n)).map(async ([name, fn]) => {
  try { await fn() } catch (e) { ok(name, false, e.message.split('\n')[0]) }
}))
await browser.close()
await server.close()
for (const r of results) { console.log(`${r.pass ? 'OK    ' : 'FEHLER'} ${r.name}${r.detail ? `  [${r.detail}]` : ''}`); failed ||= !r.pass }
process.exit(failed ? 1 : 0)
