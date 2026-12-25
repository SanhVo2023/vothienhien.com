import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const envIndex = args.indexOf('--env')
const environment = envIndex < 0 ? process.env.CLOUDFLARE_ENV : args[envIndex + 1]
if (envIndex >= 0 && !environment) throw new Error('--env requires a value')
if (environment && environment !== 'production') throw new Error('Supported environments: default preview or production')
if (environment === 'production') {
  // OpenNext embeds every supported .env mode in its server bundle.
  const privateFiles = ['.env', '.env.local', '.dev.vars', '.dev.vars.production',
    ...['production', 'development', 'test'].flatMap((mode) => ['.env.' + mode, '.env.' + mode + '.local'])]
    .filter((name) => existsSync(path.join(root, name)))
  if (privateFiles.length) {
    throw new Error('Build production from a clean checkout without local environment files: ' + privateFiles.join(', ') + '. Supply secrets through owner-managed bindings.')
  }
}
// Payload 3.93+ hashes with auth.passwordHashIterations (100000 in payload.config.ts); the old
// node_modules patch is gone. The bundle check below makes sure the Worker carries that setting.
const config = JSON.parse(readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8'))
const vars = environment ? config.env[environment].vars : config.vars
const env = { ...process.env, ...vars, CLOUDFLARE_REMOTE: 'false', CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false' }
// Workers Builds (Linux): @swc/core 1.16 (pulled in by the next-intl plugin) unpacks its native addon
// into a cache dir and refuses any dir with an ancestor writable by group/others unless that ancestor
// is a root-owned sticky dir. On the build machine both $HOME/.cache and /tmp fail that check, so pick
// the first candidate whose whole ancestor chain passes it and point SWC_NATIVE_BINDING_CACHE there.
if (process.platform === 'linux' && !process.env.SWC_NATIVE_BINDING_CACHE) {
  const uid = process.getuid?.()
  const safeChain = (dir) => {
    for (let d = path.resolve(dir); ; d = path.dirname(d)) {
      let s
      try { s = statSync(d) } catch { return false }
      const others = s.mode & 0o022, sticky = s.mode & 0o1000
      if (s.uid !== uid && s.uid !== 0) return false
      if (others && !(sticky && s.uid === 0)) return false
      if (path.dirname(d) === d) return true
    }
  }
  const candidates = [process.env.HOME, '/root', root, path.join(root, 'node_modules'), '/var/tmp', '/dev/shm', tmpdir()].filter(Boolean)
  const chosen = candidates.find((d) => existsSync(d) && safeChain(d))
  if (chosen) {
    const cache = path.join(chosen, '.swc-native-cache')
    mkdirSync(cache, { recursive: true, mode: 0o700 })
    env.SWC_NATIVE_BINDING_CACHE = cache
    console.log('SWC native cache: ' + cache)
  } else {
    console.log('SWC native cache: no safe candidate. uid=' + uid)
    for (const d of ['/', '/opt', '/opt/buildhome', root, '/tmp', '/var/tmp', '/root', '/dev/shm']) {
      try { const s = statSync(d); console.log('  ' + d + ' mode=' + (s.mode & 0o7777).toString(8) + ' uid=' + s.uid) } catch { console.log('  ' + d + ' (missing)') }
    }
  }
}
if (!environment && process.env.NEXT_PUBLIC_SITE_URL) env.NEXT_PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL
const adapterDir = path.join(root, 'node_modules/@opennextjs/cloudflare')
const adapter = JSON.parse(readFileSync(path.join(adapterDir, 'package.json'), 'utf8'))
const command = path.join(adapterDir, adapter.bin['opennextjs-cloudflare'])
const result = spawnSync(process.execPath, [command, 'build', ...(environment ? ['--env', environment] : [])], {
  cwd: root, env, stdio: 'inherit',
})
if (result.error) throw result.error
if (result.status !== 0) process.exit(result.status ?? 1)
// CI (Workers Builds) runs this too: Workers rejects PBKDF2 above 100,000 iterations.
{
  const handler = path.join(root, '.open-next/server-functions/default/handler.mjs')
  const bundle = readFileSync(handler, 'utf8')
  if (!/passwordHashIterations:\s*(1e5|100000)/.test(bundle) || !bundle.includes('pbkdf2-sha256-100k-v1:')) {
    console.error('Build stopped: the Worker bundle does not set Payload auth.passwordHashIterations to 100000.')
    process.exit(5)
  }
  console.log('PBKDF2 bundle check: OK (passwordHashIterations 100000)')
}
process.exit(0)
