/**
 * Funktionstest am fertigen Build: npm run build && npm run check
 * Einzelne Prüfungen: node scripts/check.mjs multitouch layout
 * Startet einen eigenen Server und prüft Abnahmekriterien parallel in mehreren Seiten.
 */
import { chromium } from 'playwright'
import { preview } from 'vite'

const only = process.argv.slice(2)
const port = 4199 + (only.length ? 1 + Math.floor(Math.random() * 500) : 0)
// CHECK_URL prüft statt des lokalen Builds eine veröffentlichte Adresse
const live = process.env.CHECK_URL
const server = live ? null : await preview({ preview: { port, strictPort: true, host: '127.0.0.1' }, logLevel: 'silent' })
const url = live ?? `http://127.0.0.1:${port}/`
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
  if (query.includes('debug')) await page.waitForFunction('window.__bjj', null, { timeout: 60000 })
  return { ctx, page }
}
const center = async (page, sel) => { const b = await page.locator(sel).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }
const state = (page) => page.evaluate(() => ({ id: window.__bjj.match.state.id, busy: window.__bjj.match.busy }))
const noErrors = (name, page) => ok(`${name}: keine Fehler`, page.errors.length === 0, page.errors.slice(0, 3).join(' | '))

const checks = {
  async multitouch() {
    const { ctx, page } = await open()
    await page.locator('[data-page=training]').tap()
    await page.locator('.belt[data-value=none]').tap()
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
    ok('Kamera drehen, zoomen, zurücksetzen', Math.abs(c1.yaw - c0.yaw) > 0.3 && c2.r < c1.r - 0.3 && Math.abs(c3.r - 3.05) < 0.02, JSON.stringify([c0.r, c2.r, c3.r].map((n) => +n.toFixed(2))))

    // Langes Drücken zeigt Info und löst nichts aus
    const before = await state(page)
    const label = await page.evaluate(() => document.querySelector('.a1 .lb').textContent)
    const k = { ...(await center(page, '.a1')), id: 9 }
    await touch('touchStart', [k]); await page.waitForTimeout(600)
    const info = await page.evaluate(() => document.querySelector('#info').classList.contains('show') && document.querySelector('#info h3').textContent)
    await touch('touchEnd', []); await page.waitForTimeout(100)
    ok('Langes Drücken zeigt nur die Info', info === label && (await state(page)).id === before.id, String(info))
    noErrors('Bedienung', page)
    await ctx.close()
  },

  // Alle Aktionen abspielen; niemand verlässt die Matte, keine ungültigen Werte
  graphGi: () => playAll('gi'),
  graphNoGi: () => playAll('nogi'),

  /** Jede Technik der Bibliothek lässt sich im Drill mit der angezeigten Taste zu Ende spielen und wird erkannt */
  drillsGi: () => playDrills('gi'),
  drillsNoGi: () => playDrills('nogi'),

  /** Ganze Karriere von White Belt bis Weltmeisterschaft, nur über sichtbare Tasten */
  async career() {
    const { ctx, page } = await open()
    const r = await page.evaluate(() => {
      const g = window.__bjj, { match, session, progress, hud } = g
      g.paused = true
      const log = [], buttons = []
      let result = null, frames = 0, stuck = 0, losses = 0, guardPull = false, draws = 0
      const show = hud.showResult.bind(hud)
      hud.showResult = (x) => { if (x) result = x; show(x) }
      const round = (plan) => {
        result = null
        g.play(plan)
        for (let i = 0; i < 60 * 200 && !result; i++) {
          if (!match.busy && i % 14 === 0) {
            // Die Tasten wechseln mit einer kurzen Verzögerung, hier läuft die Zeit aber im Zeitraffer
            const list = match.actions, next = list.find((a) => a.id === session.nextAction())
            if (next) match.perform(next)
            // Beim Guard Puller erst einmal warten, damit er seine Eröffnung zeigt
            else if (plan.kind === 'fight' && plan.tournament === 0 && plan.fight === 1 && match.state.id === 'stand.neutral' && i < 400) { /* warten */ }
            else if (list.length) {
              const score = (a) => (match.rival.opened.has(a.id) ? 2 : 0) + (a.kind === 'submission' ? 1 : 0) - (match.rival.telegraphed.has(a.id) ? 2 : 0) + Math.random()
              match.perform([...list].sort((a, b) => score(b) - score(a))[0])
            } else stuck++
          }
          match.update(1 / 60, 0, 0); session.update(1 / 60); frames++
          if (match.state.id === 'cgt.inside' && plan.kind === 'fight') guardPull = true
          if (/verlor|Niederlage/i.test(document.querySelector('#result').textContent)) losses++
        }
        if (!result) { log.push(`kein Ende: ${JSON.stringify(plan)} in ${match.state.id}`); return false }
        buttons.push(result.buttons.length)
        return true
      }
      let guardCount = 0
      while (progress.next && guardCount++ < 400) {
        const c = progress.career
        if (progress.trainingLeft) {
          const o = progress.offer('gi')
          const plan = [{ kind: 'drill', technique: o.drill, career: true }, { kind: 'spot', spot: o.spot }, { kind: 'spar', style: o.style }][c.sessions % 3]
          if (!round(plan)) break
        } else {
          const t = c.tournament, f = c.fight
          if (!round({ kind: 'fight', tournament: t, fight: f })) break
          if (progress.career.tournament === t && progress.career.fight === f) draws++
          for (const id of ['grips', 'power', 'finish', 'pressure', 'cardio', 'vision']) progress.buy(id)
        }
      }
      const c = progress.career
      return { log, stuck, losses, guardPull, draws, runden: buttons.length, siege: c.wins, taps: c.taps, guertel: progress.belt, turnier: c.tournament, upgrades: Object.values(c.levels).reduce((a, b) => a + b, 0), punkte: c.points, gold: progress.giUnlocked('gold'), minuten: Math.round(frames / 3600), leer: buttons.some((n) => !n) }
    })
    ok('Karriere bis zum Weltmeister spielbar', !r.log.length && r.turnier === 10 && r.gold && r.guertel === 5 && !r.leer, JSON.stringify(r))
    ok('Guard Puller zieht Guard', r.guardPull)
    ok('Niemand kann verlieren', r.losses === 0)
    await page.evaluate(() => { window.__bjj.paused = false })
    await page.reload()
    await page.waitForFunction('window.__bjj', null, { timeout: 60000 })
    ok('Karriere bleibt gespeichert', await page.evaluate(() => window.__bjj.progress.career.tournament === 10 && document.querySelector('.rank h2').textContent === 'Black Belt'))
    noErrors('Karriere', page)
    await ctx.close()
  },

  /** Ein Kampf nur mit echten Berührungen: Training antippen, spielen, Pause, weiter */
  async flow() {
    const { ctx, page } = await open()
    await page.locator('.unit').first().tap()
    await page.waitForTimeout(700)
    const drill = await page.evaluate(() => !document.querySelector('#steps').hidden && !!document.querySelector('.act.next'))
    await page.locator('.act.next').tap()
    await page.waitForTimeout(1700)
    const step = await page.evaluate(() => document.querySelectorAll('#steps .done').length)
    await page.locator('#pause').tap()
    await page.waitForTimeout(350)
    const weiter = await page.locator('.side .go').isVisible()
    await page.locator('.side .go').tap()
    await page.waitForTimeout(350)
    const back = await page.evaluate(() => !document.querySelector('#hud').classList.contains('hidden'))
    ok('Training starten, Schritt spielen, Pause, weiter', drill && step >= 1 && weiter && back, JSON.stringify({ drill, step, weiter, back }))
    // Kampf: Zeit läuft ab, es gibt ein Ergebnis mit Revanche
    await page.evaluate(() => { const g = window.__bjj; g.play({ kind: 'fight', tournament: 0, fight: 0 }); g.session.time = 0.4 })
    await page.waitForTimeout(1500)
    const end = await page.evaluate(() => document.querySelector('#result.show h2')?.textContent)
    await page.locator('#result .main').tap()
    await page.waitForTimeout(400)
    const again = await page.evaluate(() => !document.querySelector('#result').classList.contains('show') && window.__bjj.session.time > 170)
    ok('Zeit abgelaufen: Unentschieden und Revanche', end === 'Unentschieden' && again, `${end}, ${again}`)
    noErrors('Ablauf', page)
    await ctx.close()
  },

  async settingsAndOffline() {
    const { ctx, page } = await open({}, '')
    const ready = () => page.waitForFunction(() => document.querySelector('#loading').classList.contains('done'), null, { timeout: 60000 })
    await ready()
    await page.waitForTimeout(600)
    await page.locator('[data-page=settings]').tap()
    for (const [k, v] of [['mode', 'nogi'], ['view', 'first'], ['atmo', 'false']]) await page.locator(`.seg[data-key=${k}] [data-value="${v}"]`).tap()
    await page.locator('.belt[data-value=purple]').tap()
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.waitForFunction(async () => (await caches.keys()).length > 0)
    await page.waitForTimeout(500)
    await ctx.setOffline(true)
    await page.reload()
    await ready()
    await page.waitForTimeout(600)
    await page.locator('[data-page=settings]').tap()
    const on = await page.evaluate(() => [...document.querySelectorAll('#page .on')].map((e) => e.dataset.value))
    ok('Startet offline', true)
    ok('Einstellungen bleiben erhalten', ['purple', 'nogi', 'first', 'false'].every((t) => on.includes(t)), on.join(', '))
    ok('Keine Debug-Anzeige im Normalbetrieb', await page.evaluate(() => document.querySelector('#fps').hidden && !window.__bjj && !document.querySelector('#editor')))
    await ctx.close()
  },

  async layout() {
    await Promise.all([[1024, 768], [1194, 834], [1366, 1024], [1133, 744]].map(async ([w, h]) => {
      const { ctx, page } = await open({ viewport: { width: w, height: h } })
      // Menüseiten: nichts ragt seitlich heraus, kein abgeschnittener Text
      const menu = await page.evaluate(() => {
        const bad = []
        for (const p of ['career', 'training', 'library', 'settings']) {
          document.querySelector(`[data-page=${p}]`).click()
          const page = document.querySelector('#page')
          if (page.scrollWidth > page.clientWidth + 1) bad.push(p)
          for (const b of page.querySelectorAll('button')) { if (b.scrollWidth > b.clientWidth + 1) bad.push(b.textContent.slice(0, 24)); if (b.offsetHeight < 38) bad.push(`klein: ${b.textContent}`) }
        }
        return bad
      })
      // Alle Teilzustände: Text passt in die Tasten
      const r = await page.evaluate(async () => {
        const g = window.__bjj
        g.play({ kind: 'fight', tournament: 0, fight: 0 }); g.paused = true
        g.match.rival.level = 0
        const bad = new Set()
        let overlap = 0, size = 0, inside = true
        for (const s of Object.values(g.states)) {
          g.match.jump(s.id)
          const acts = [...document.querySelectorAll('.act:not(.empty)')], b = acts.map((e) => e.getBoundingClientRect())
          size = document.querySelector('.act').offsetWidth
          for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (Math.hypot(b[i].x - b[j].x, b[i].y - b[j].y) < b[i].width * 0.98) overlap++
          inside &&= b.every((q) => q.right <= innerWidth && q.bottom <= innerHeight)
          for (const e of acts) {
            const kids = [...e.children], height = kids.reduce((n, k) => n + k.offsetHeight, 0)
            if (height > size * 0.93 || kids.some((k) => k.scrollWidth > size)) bad.add(`${kids[1].textContent} (${height})`)
          }
        }
        return { size, overlap, inside, bad: [...bad] }
      })
      ok(`Layout ${w}×${h}`, r.size >= 72 && !r.overlap && r.inside && !r.bad.length && !menu.length, JSON.stringify({ ...r, menu }))
      await ctx.close()
    }))
  },
}

async function playAll(mode) {
  const { ctx, page } = await open()
  const r = await page.evaluate((mode) => {
    const g = window.__bjj, { match, states, player, opponent, actionsFor } = g
    g.setPlaying(true); g.paused = true
    g.hud.setState = () => {}
    match.rival.level = 0
    match.setMode(mode)
    let max = 0, played = 0, maxButtons = 0, reach = 0
    const bad = new Set(), deep = {}
    const probe = (name) => {
      for (const f of [player, opponent]) {
        max = Math.max(max, Math.abs(f.ground.x), Math.abs(f.ground.z))
        for (const b of ['head', 'handL', 'handR', 'footL', 'footR']) {
          const p = f.bonePos(b)
          if (![p.x, p.y, p.z].every(Number.isFinite)) bad.add(`${name}: ungültig`)
          else if (p.y < -0.04) bad.add(`${name}: ${b} unter der Matte ${(p.y * 100).toFixed(0)} cm`)
          reach = Math.max(reach, Math.abs(p.x), Math.abs(p.z))
        }
      }
    }
    for (const s of Object.values(states)) {
      const list = actionsFor(s, mode)
      maxButtons = Math.max(maxButtons, list.length)
      for (const a of list) {
        const name = `${s.id}/${a.id}`
        match.jump(s.id)
        for (let i = 0; i < 4; i++) match.update(1 / 60, 0, 0)
        match.perform(a)
        let i = 0
        for (; i < 400 && (i < 2 || match.busy); i++) { match.update(1 / 40, 0, 0); if (i % 2 === 0) probe(name); if (a.tap && i > 2 * 40) break }
        if (match.busy && !a.tap) bad.add(`${name}: hängt`)
        if (!a.tap && match.state.id !== a.to) bad.add(`${name}: landet in ${match.state.id}`)
        for (let k = 0; k < 12; k++) match.update(1 / 60, 0, 0)
        const d = g.deepest().depth
        if (d > 0.09) deep[name] = +(d * 100).toFixed(0)
        played++
      }
      // In alle Ecken laufen
      match.jump(s.id)
      for (const [x, z] of [[1, 0], [0.7, 0.7], [0, -1], [-1, 0], [-0.7, 0.7]]) for (let i = 0; i < 70; i++) { match.update(1 / 30, x, z); if (i % 10 === 0) probe(s.id) }
    }
    return { max, bad: [...bad], played, maxButtons, reach, deep }
  }, mode)
  ok(`${mode}: alle Aktionen laufen durch`, !r.bad.length && r.played > 180, JSON.stringify({ gespielt: r.played, fehler: r.bad.slice(0, 12), anzahl: r.bad.length }))
  ok(`${mode}: Standpunkte bleiben auf der Matte`, r.max <= 2.3, `${r.max.toFixed(2)} m von der Mitte`)
  ok(`${mode}: auch Hände, Füße, Köpfe`, r.reach <= 2.95, `${r.reach.toFixed(2)} m`)
  ok(`${mode}: höchstens 4 Tasten`, r.maxButtons <= 4, String(r.maxButtons))
  const deep = Object.entries(r.deep).sort((a, b) => b[1] - a[1])
  // Brust an Brust drückt sich Stoff weich ein, deshalb ist erst viel mehr davon ein Fehler
  ok(`${mode}: Körper stecken nicht ineinander`, !deep.some(([, d]) => d > 18), `über 9 cm: ${deep.length} ${deep.slice(0, 6).map((d) => d.join(' ')).join(', ')}`)
  noErrors(mode, page)
  await ctx.close()
}

async function playDrills(mode) {
  const { ctx, page } = await open()
  const r = await page.evaluate((mode) => {
    const g = window.__bjj, { match, session, progress } = g
    g.paused = true
    if (mode === 'nogi') { document.querySelector('[data-page=settings]').click(); document.querySelector('.seg[data-key=mode] [data-value=nogi]').click() }
    document.querySelector('[data-page=library]').click()
    const ids = [...document.querySelectorAll('[data-technique]')].map((b) => b.dataset.technique)
    const bad = []
    // Widerstand wie ein Blue Belt: Abwehr kommt vor, die Anzeige muss trotzdem ans Ziel führen
    for (const id of ids) {
      g.play({ kind: 'drill', technique: id })
      match.rival.level = 2
      match.reset()
      const before = progress.stat(id)?.n ?? 0
      let i = 0, presses = 0
      for (; i < 60 * 90 && session.reps < 1; i++) {
        if (!match.busy && i % 12 === 0) {
          const next = match.actions.find((a) => a.id === session.nextAction())
          if (next) { match.perform(next); presses++ }
        }
        match.update(1 / 60, 0, 0); session.update(1 / 60)
      }
      if (session.reps < 1) bad.push(`${id}: nicht fertig (${match.state.id}, Schritt ${session.step}, ${presses} Tasten)`)
      else if ((progress.stat(id)?.n ?? 0) <= before) bad.push(`${id}: nicht erkannt`)
    }
    return { count: ids.length, bad }
  }, mode)
  ok(`${mode}: jede Technik lässt sich drillen`, !r.bad.length && r.count > 70, JSON.stringify({ techniken: r.count, probleme: r.bad.slice(0, 15), anzahl: r.bad.length }))
  noErrors(`${mode} Drills`, page)
  await ctx.close()
}

let failed = false
await Promise.all(Object.entries(checks).filter(([n]) => !only.length || only.includes(n)).map(async ([name, fn]) => {
  const t = Date.now()
  try { await fn() } catch (e) { ok(name, false, e.message.split('\n')[0]) }
  if (process.env.TIMES) console.log(`${name}: ${((Date.now() - t) / 1000).toFixed(0)} s`)
}))
await browser.close()
await server?.close()
for (const r of results) { console.log(`${r.pass ? 'OK    ' : 'FEHLER'} ${r.name}${r.detail ? `  [${r.detail}]` : ''}`); failed ||= !r.pass }
process.exit(failed ? 1 : 0)
