import assert from 'node:assert/strict'
import {readFileSync, readdirSync, statSync} from 'node:fs'
import {parks, groundFile, thumb} from '../docs/grounds.js'
import {profiles} from '../docs/profiles.js'

const root = new URL('../docs/', import.meta.url)
const mount = new URL('https://example.org/after-school-fc/')
const text = file => readFileSync(new URL(file, root), 'utf8')
const checked = new Set()
function check(ref) {
  const url = new URL(ref, mount)
  assert(url.href.startsWith(mount.href), 'Path escapes the Pages project: ' + ref)
  const path = url.pathname.slice(mount.pathname.length)
  const stat = statSync(new URL(path, root))
  assert(stat.isFile() && stat.size > 0, ref)
  checked.add(path)
}

for(const [,ref] of text('index.html').matchAll(/(?:href|src)="([^"]+)"/g)) check(ref)
for(const file of readdirSync(root).filter(f => f.endsWith('.js'))){
  for(const [,ref] of text(file).matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) check(ref)
}
const manifest = JSON.parse(text('game.webmanifest'))
for(const ref of [manifest.start_url,manifest.scope]) assert.equal(new URL(ref,mount).href, mount.href)
for(const icon of manifest.icons) check(icon.src)
for(const file of ['cast.webp','yukino.webp','touma.webp','jujutsu.webp','clubs.webp','nanami.webp']) check(file)
for(const {world} of profiles) assert(parks.includes(world),world)
for(const key of parks) {
  check(groundFile(key))
  check(thumb(key))
  check('./audio/'+key+'.mp3')
}
console.log('Pages project paths verified:',checked.size,'files across',parks.length,'grounds')
