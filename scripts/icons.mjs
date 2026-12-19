/** Erzeugt die App-Icons aus einer Zeichnung: node scripts/icons.mjs */
import { chromium } from 'playwright'
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><radialGradient id="g" cx="50%" cy="22%" r="85%"><stop offset="0" stop-color="#8a3a2c"/><stop offset=".55" stop-color="#4a1719"/><stop offset="1" stop-color="#180a0b"/></radialGradient></defs>
<rect width="512" height="512" fill="url(#g)"/>
<g stroke="#2a0d0e" stroke-width="7" opacity=".8"><path d="M0 330H512M256 330V512"/></g>
<g stroke-linejoin="round" stroke="#1a0c0a" stroke-width="10">
<path d="M-20 196H532V272H-20z" fill="#efe6d6"/>
<path d="M238 250 172 424 240 448 290 262z" fill="#e2d7c3"/><path d="M194 366 262 390 240 448 172 424z" fill="#151213"/>
<path d="M274 250 340 424 272 448 222 262z" fill="#f7f0e3"/>
<path d="M196 178 318 172 330 286 204 298z" fill="#f7f0e3"/></g>
<path d="M214 212 316 206" stroke="#cdbfa8" stroke-width="7" stroke-linecap="round"/></svg>`
const browser = await chromium.launch({ channel: 'msedge' })
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
  await page.screenshot({ path: `public/icons/icon-${size}.png` })
}
await browser.close()