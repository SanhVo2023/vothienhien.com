// Use the Payload runner so the existing CLI binding selection is respected:
// payload run scripts/import-legacy-publications.mts [-- --apply]
// Remote imports run only through Cockpit. This script does not load or print secrets.
import { importLegacyPublications } from './legacy-publications.js'
const allowed = new Set(['--apply'])
if (process.argv.slice(2).some(arg => !allowed.has(arg))) throw new Error('Usage: payload run scripts/import-legacy-publications.mts [-- --apply]')
const email = process.env.APOLO_IMPORT_ADMIN_EMAIL
if (!email) throw new Error('Set APOLO_IMPORT_ADMIN_EMAIL to the reviewed import administrator')
const { getPayload } = await import('payload')
const { default: config } = await import('../src/payload.config.js')
const { disposeBindings } = await import('../src/lib/cloudflare.js')
try {
  const payload = await getPayload({ config })
  const users = await payload.find({ collection: 'users', where: { email: { equals: email } }, depth: 0, limit: 1 })
  const admin = users.docs[0]
  if (admin?.role !== 'admin') throw new Error('Import administrator was not found')
  console.log(JSON.stringify(await importLegacyPublications(payload, admin, process.argv.includes('--apply')), null, 2))
} finally { await disposeBindings() }
