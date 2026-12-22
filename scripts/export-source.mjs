// Owner-run only: a private, consistent snapshot of the inspected profile public schema.
// This script never imports Payload or runs schema synchronization/migrations.
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, open, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { parse } from 'dotenv'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const schema = 'public'
// Exact boundary confirmed by the owner-run metadata inspection. Refuse drift.
const expectedTables = [
  'authors', 'authors_locales', 'contact_submissions', 'credentials', 'credentials_locales',
  'footer', 'footer_ecosystem_links', 'footer_locales', 'header', 'header_navigation',
  'header_navigation_locales', 'media', 'media_locales', 'pages', 'pages_locales', 'payload_kv',
  'payload_locked_documents', 'payload_locked_documents_rels', 'payload_migrations',
  'payload_preferences', 'payload_preferences_rels', 'perspectives', 'perspectives_locales',
  'practice_areas', 'practice_areas_key_stats', 'practice_areas_locales', 'profile',
  'publications', 'publications_locales', 'representative_matters', 'representative_matters_locales',
  'site_settings', 'site_settings_locales', 'timeline_events', 'timeline_events_locales', 'users', 'users_sessions',
].sort()
const directory = path.join(root, '.migration-private', 'source-' + randomUUID())
const quote = value => '"' + value.replaceAll('"', '""') + '"'
let client
try {
  // The owner command reads this existing private file; its values are never printed.
  const legacy = parse(await readFile(path.join(root, '.env'), 'utf8'))
  const connectionString = process.env.DATABASE_URI || legacy.DATABASE_URI
  if (!connectionString) throw Object.assign(new Error(), { code: 'SOURCE_CONFIG_MISSING' })
  client = new pg.Client({ connectionString, connectionTimeoutMillis: 15000,
    query_timeout: 65000, application_name: 'apolo-read-only-migration-export' })
  client.on('error', () => {})
  await client.connect()
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  // Poolers may reject startup statement_timeout; scope it to this transaction.
  await client.query("SET LOCAL statement_timeout = '60s'")
  const readOnly = await client.query('SHOW transaction_read_only')
  if (readOnly.rows[0]?.transaction_read_only !== 'on') throw Object.assign(new Error(), { code: 'READ_ONLY_REQUIRED' })
  const tables = await client.query(`SELECT table_name FROM information_schema.tables
    WHERE table_schema = $1 AND table_type = 'BASE TABLE' ORDER BY table_name`, [schema])
  if (JSON.stringify(tables.rows.map(row => row.table_name).sort()) !== JSON.stringify(expectedTables)) {
    throw Object.assign(new Error(), { code: 'SOURCE_SCHEMA_CHANGED' })
  }
  await mkdir(directory, { recursive: true })
  const manifest = { format: 'apolo-postgres-data-snapshot-v1', schema, startedAt: new Date().toISOString(),
    readOnly: true, isolation: 'repeatable read', tables: [] }
  for (const { table_name: table } of tables.rows) {
    const columns = await client.query(`SELECT column_name, data_type, udt_name, is_nullable, column_default
      FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`, [schema, table])
    const qualified = quote(schema) + '.' + quote(table)
    const count = await client.query('SELECT count(*)::text AS count FROM ' + qualified)
    const expected = Number(count.rows[0].count)
    if (!Number.isSafeInteger(expected)) throw Object.assign(new Error(), { code: 'ROW_COUNT_UNSUPPORTED' })
    const filename = encodeURIComponent(table) + '.jsonl'
    const file = await open(path.join(directory, filename), 'wx', 0o600)
    const checksum = createHash('sha256')
    let rows = 0
    try {
      // PostgreSQL serializes dates, numeric values, JSON, and bytea before Node sees them.
      await client.query('DECLARE apolo_export_cursor NO SCROLL CURSOR FOR SELECT row_to_json(source)::text AS record FROM ' + qualified + ' AS source')
      while (true) {
        const batch = await client.query('FETCH FORWARD 250 FROM apolo_export_cursor')
        if (!batch.rows.length) break
        for (const { record } of batch.rows) {
          JSON.parse(record)
          const line = record + '\n'
          await file.writeFile(line, 'utf8')
          checksum.update(line)
          rows++
        }
      }
      await client.query('CLOSE apolo_export_cursor')
      await file.sync()
    } finally {
      await file.close()
    }
    if (rows !== expected) throw Object.assign(new Error(), { code: 'ROW_COUNT_MISMATCH' })
    manifest.tables.push({ table, filename, rows, sha256: checksum.digest('hex'), columns: columns.rows })
  }
  await client.query('COMMIT')
  manifest.completedAt = new Date().toISOString()
  // Written last: a directory without this manifest is an incomplete export.
  await writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  console.log(JSON.stringify({ status: 'complete', schema, directory,
    tables: manifest.tables.map(({ table, rows, sha256 }) => ({ table, rows, sha256 })) }, null, 2))
} catch (error) {
  if (client) await client.query('ROLLBACK').catch(() => {})
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]+$/.test(error.code) ? error.code : 'EXPORT_FAILED'
  console.error(JSON.stringify({ status: 'failed', code, directory,
    note: 'No source writes were issued. Partial snapshot files are private; no completed manifest was written.' }))
  process.exitCode = 1
} finally {
  await client?.end().catch(() => {})
}
