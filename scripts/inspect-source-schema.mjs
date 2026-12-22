// Owner-run only. Inspect schema metadata before choosing an export boundary.
// This file never imports Payload, reads records, or changes the source schema.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { parse } from 'dotenv'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let client
try {
  const legacy = parse(await readFile(path.join(root, '.env'), 'utf8'))
  const connectionString = process.env.DATABASE_URI || legacy.DATABASE_URI
  if (!connectionString) throw Object.assign(new Error(), { code: 'SOURCE_CONFIG_MISSING' })
  client = new pg.Client({ connectionString, connectionTimeoutMillis: 15000,
    query_timeout: 65000, application_name: 'apolo-read-only-schema-inspection' })
  client.on('error', () => {})
  await client.connect()
  await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  await client.query("SET LOCAL statement_timeout = '60s'")
  const readOnly = await client.query('SHOW transaction_read_only')
  if (readOnly.rows[0]?.transaction_read_only !== 'on') throw Object.assign(new Error(), { code: 'READ_ONLY_REQUIRED' })
  const result = await client.query('SELECT current_schema() AS schema')
  const schema = result.rows[0]?.schema
  if (!schema) throw Object.assign(new Error(), { code: 'SOURCE_SCHEMA_MISSING' })
  const tables = await client.query(`SELECT table_name FROM information_schema.tables
    WHERE table_schema = $1 AND table_type = 'BASE TABLE' ORDER BY table_name`, [schema])
  await client.query('COMMIT')
  console.log(JSON.stringify({ status: 'complete', schema, readOnly: true,
    tables: tables.rows.map(({ table_name }) => table_name),
    note: 'Metadata only. No records, credentials, hostnames, or connection strings are printed.' }, null, 2))
} catch (error) {
  if (client) await client.query('ROLLBACK').catch(() => {})
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]+$/.test(error.code) ? error.code : 'INSPECTION_FAILED'
  console.error(JSON.stringify({ status: 'failed', code }))
  process.exitCode = 1
} finally {
  await client?.end().catch(() => {})
}
