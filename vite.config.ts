import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

/** Schreibt nach dem Build einen Service Worker mit der genauen Dateiliste */
function offline(): Plugin {
  let out = ''
  return {
    name: 'offline',
    apply: 'build',
    configResolved(c) { out = resolve(c.root, c.build.outDir) },
    closeBundle() {
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => relative(out, join(f.parentPath, f.name)).replaceAll('\\', '/'))
        .sort()
      const hash = createHash('sha256')
      for (const f of files) hash.update(f).update(readFileSync(join(out, f)))
      const template = readFileSync(new URL('./scripts/sw.template.js', import.meta.url), 'utf8')
      writeFileSync(join(out, 'sw.js'), template
        .replace('__CACHE__', JSON.stringify(`bjj-keller-${hash.digest('hex').slice(0, 12)}`))
        .replace('__FILES__', JSON.stringify(['./', ...files.map((f) => `./${f}`)])))
    },
  }
}

export default defineConfig({
  // Relativ, damit die App unter jedem GitHub-Pages-Pfad läuft
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [
    { name: 'version', transformIndexHtml: (html) => html.replace('%VERSION%', version) },
    offline(),
  ],
})
