/**
 * Veröffentlicht den Projektstand ohne Git über die GitHub-Schnittstelle.
 * node scripts/publish.mjs "Nachricht" [--dry]
 * Als Absender dient die noreply-Adresse, weil das Projekt öffentlich ist.
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const REPO = 'bjj-keller'
const SKIP = new Set(['node_modules', 'dist', 'artifacts', '.claude', '.git'])
const gh = process.env.GH ?? 'C:\\Program Files\\GitHub CLI\\gh.exe'
const dry = process.argv.includes('--dry')
const message = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'Neuer Stand'

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  SKIP.has(e.name) || e.name.endsWith('.log') ? [] : e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])
const files = walk('.').map((f) => ({ path: relative('.', f).replaceAll('\\', '/'), data: readFileSync(f) }))

if (dry) {
  console.log(files.map((f) => `${f.path}  ${f.data.length}`).join('\n'))
  console.log(`${files.length} Dateien, ${Math.round(files.reduce((n, f) => n + f.data.length, 0) / 1024)} kB`)
  process.exit(0)
}

const api = (method, path, body) => JSON.parse(execFileSync(gh, ['api', '-X', method, path, ...(body ? ['--input', '-'] : [])],
  { input: body ? JSON.stringify(body) : undefined, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['pipe', 'pipe', 'pipe'] }) || 'null')
/** Nur "nicht gefunden" gilt als fehlend, jeder andere Fehler bricht ab */
const find = (path) => {
  try { return api('GET', path) } catch (e) {
    if (/HTTP 404|HTTP 409/.test(String(e.stderr))) return null
    throw new Error(String(e.stderr || e.message))
  }
}

const user = api('GET', 'user')
const repo = `repos/${user.login}/${REPO}`
const who = { name: user.login, email: `${user.id}+${user.login}@users.noreply.github.com` }

if (!find(repo)) {
  api('POST', 'user/repos', { name: REPO, description: 'BJJ-Lernspiel fürs iPad', private: false, has_wiki: false, has_projects: false })
  console.log('Projekt angelegt')
}
if (!find(`${repo}/git/ref/heads/main`)) {
  const first = files.find((f) => f.path === '.gitignore')
  api('PUT', `${repo}/contents/.gitignore`, { message: 'Projekt anlegen', branch: 'main', content: first.data.toString('base64'), author: who, committer: who })
}
if (!find(`${repo}/pages`)) {
  api('POST', `${repo}/pages`, { build_type: 'workflow' })
  console.log('GitHub Pages eingeschaltet')
}

const parent = api('GET', `${repo}/git/ref/heads/main`).object.sha
const tree = files.map(({ path, data }) => {
  const entry = { path, mode: '100644', type: 'blob' }
  return path.endsWith('.png')
    ? { ...entry, sha: api('POST', `${repo}/git/blobs`, { content: data.toString('base64'), encoding: 'base64' }).sha }
    : { ...entry, content: data.toString('utf8') }
})
const { sha: treeSha } = api('POST', `${repo}/git/trees`, { tree })
const commit = api('POST', `${repo}/git/commits`, { message, tree: treeSha, parents: [parent], author: who, committer: who })
api('PATCH', `${repo}/git/refs/heads/main`, { sha: commit.sha, force: false })
console.log(`Hochgeladen: ${commit.sha.slice(0, 7)}, ${files.length} Dateien`)
console.log(`https://${user.login.toLowerCase()}.github.io/${REPO}/`)
