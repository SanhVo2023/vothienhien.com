import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { saveIntake, parseIntake, IntakeError, readIntakeBody } from '../src/lib/intake'
import { deliverContactNotification, dispatchContactNotifications, consumeContactNotifications } from '../src/lib/contact-delivery'

const directory = path.join(process.env.LOCALAPPDATA || tmpdir(), 'Apolo', 'state', 'profile-intake-' + Date.now())
Object.assign(process.env, { NODE_ENV: 'production', APOLO_LOCAL_TEST: 'true', CLOUDFLARE_REMOTE: 'false',
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', APOLO_LOCAL_STATE: directory + '/v3',
  PAYLOAD_SECRET: 'local-test-signing-key-never-use-for-production', NEXT_PUBLIC_SITE_URL: 'http://localhost:8883' })
delete process.env.CLOUDFLARE_ENV
const { getBindings, disposeBindings } = await import('../src/lib/cloudflare')
let passed = 0
const evidence: string[] = []
async function check(name: string, run: () => Promise<void>) { await run(); passed++; evidence.push(name); console.log('PASS: ' + name) }
try {
  const env = await getBindings()
  const { getPayload, createLocalReq } = await import('payload')
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  const { migrations } = await import('../src/migrations')
  const args = { db: payload.db.drizzle, payload, req: await createLocalReq({}, payload) }
  for (const migration of migrations.slice(0, -1)) await migration.up(args)
  const { statements, up } = await import('../src/migrations/20261019_192233_standalone_intake')
  await env.D1.prepare("INSERT INTO contact_submissions (id, name, email, message, status, created_at, updated_at) VALUES (1, 'Legacy fixture', 'legacy@example.invalid', 'Legacy message', 'reviewed', '2026-01-01', '2026-01-02')").run()
  const legacy = await env.D1.prepare('SELECT * FROM contact_submissions WHERE id = 1').first<Record<string, unknown>>()
  await check('additive migration rolls back atomically and preserves legacy enquiries without sending', async () => {
    await assert.rejects(env.D1.batch([...statements.slice(0, 9), 'SELECT * FROM deliberately_missing_table', ...statements.slice(9)].map(sql => env.D1.prepare(sql))))
    assert.equal(await env.D1.prepare("SELECT name FROM sqlite_master WHERE name = 'contact_settings'").first(), null)
    assert.deepEqual(await env.D1.prepare('SELECT * FROM contact_submissions WHERE id = 1').first(), legacy)
    await up(args)
    const after = await env.D1.prepare('SELECT * FROM contact_submissions WHERE id = 1').first<Record<string, unknown>>()
    for (const [key, value] of Object.entries(legacy!)) assert.equal(after![key], value)
    assert.equal(after!.notification_status, 'not_requested')
    assert.equal(after!.notification_attempts, 0)
    assert.equal((await env.D1.prepare('PRAGMA foreign_key_check').all()).results.length, 0)
  })
  const password = 'local-worker-test-password-never-use-in-production'
  const admin = { ...await payload.create({ collection: 'users', data: { name: 'Local intake reviewer', email: 'runtime-test@example.invalid', password, role: 'admin' } }), collection: 'users' as const }
  const editor = { ...await payload.create({ collection: 'users', data: { name: 'Local intake editor', email: 'editor@example.invalid', password, role: 'editor' } }), collection: 'users' as const }
  const settings = { enabled: true, turnstileSiteKey: '1x00000000000000000000AA', notificationEmail: 'staff@example.invalid', previewHostnames: ['example.com', '127.0.0.1', 'localhost'] }
  await payload.updateGlobal({ slug: 'contact-settings', data: settings })
  const makeInput = () => ({ requestId: randomUUID(), token: 'local-token', name: 'PRIVATE client name',
    email: 'client@example.invalid', phone: '0900000000', message: 'PRIVATE client message', matterType: 'corporate', language: 'en' })
  const options = { payload, limiter: { limit: async () => ({ success: true }) }, secret: 'local-placeholder',
    environment: 'preview', action: 'contact', attribution: { sourceUrl: 'https://vothienhien.com/contact', acceptLanguage: 'en-CA', userAgent: 'local-intake-fixture' }, transport: async () => Response.json({ success: true, hostname: 'vothienhien.com', action: 'contact' }) }
  const create = () => saveIntake(makeInput(), options)
  const doc = (id: number) => payload.findByID({ collection: 'contact-submissions', id, depth: 0 })
  const fail = (status: number) => (error: unknown) => error instanceof IntakeError && error.status === status

  await check('anonymous/editor enquiries and settings stay private; direct public writes are denied', async () => {
    for (const user of [undefined, editor]) {
      await assert.rejects(payload.find({ collection: 'contact-submissions', overrideAccess: false, user }))
      await assert.rejects(payload.create({ collection: 'contact-submissions', overrideAccess: false, user, data: { name: 'Bypass', email: 'bypass@example.invalid', message: 'No token' } }))
      await assert.rejects(payload.findGlobal({ slug: 'contact-settings', overrideAccess: false, user }))
      await assert.rejects(payload.updateGlobal({ slug: 'contact-settings', overrideAccess: false, user, data: { enabled: false } }))
    }
  })
  await check('bounded JSON rejects oversize, malformed, invalid UTF-8 and non-JSON bodies', async () => {
    for (const [body, type, status] of [['x'.repeat(32769), 'application/json', 413], ['{', 'application/json', 400], ['{}', 'text/plain', 415]] as const) {
      await assert.rejects(readIntakeBody(new Request('http://localhost/api/contact', { method: 'POST', headers: { 'content-type': type }, body })), fail(status))
    }
    await assert.rejects(readIntakeBody(new Request('http://localhost/api/contact', { method: 'POST', headers: { 'content-type': 'application/json' }, body: new Uint8Array([0xc3, 0x28]) })), fail(400))
    for (const changed of [{ name: {} }, { requestId: 'forged' }, { token: '' }, { message: 'x'.repeat(5001) }, { name: 'x\u0000y' }]) assert.throws(() => parseIntake({ ...makeInput(), ...changed }), fail(400))
  })
  await check('challenge failure, wrong hostname/action and verification outages never save', async () => {
    for (const result of [{ success: false }, { success: true, hostname: 'wrong.invalid', action: 'contact' }, { success: true, hostname: 'vothienhien.com', action: 'login' }]) {
      await assert.rejects(saveIntake(makeInput(), { ...options, transport: async () => Response.json(result) }), fail(400))
    }
    await assert.rejects(saveIntake(makeInput(), { ...options, transport: async () => { throw new Error('network') } }), fail(503))
    await assert.rejects(saveIntake(makeInput(), { ...options, transport: async () => new Response('invalid') }), fail(503))
  })
  await check('disabled intake, missing keys, rate limits and production dummy keys fail closed', async () => {
    await payload.updateGlobal({ slug: 'contact-settings', data: { enabled: false } })
    await assert.rejects(create(), fail(503))
    await payload.updateGlobal({ slug: 'contact-settings', data: settings })
    await assert.rejects(saveIntake(makeInput(), { ...options, secret: undefined }), fail(503))
    await assert.rejects(saveIntake(makeInput(), { ...options, action: '' }), fail(503))
    await assert.rejects(saveIntake(makeInput(), { ...options, limiter: { limit: async () => ({ success: false }) } }), fail(429))
    await assert.rejects(saveIntake(makeInput(), { ...options, environment: 'production', secret: '1x0000000000000000000000000000000AA' }), fail(503))
    await assert.rejects(saveIntake(makeInput(), { ...options, environment: 'production', transport: async () => Response.json({ success: true, hostname: 'example.com', action: 'contact' }) }), fail(400))
  })
  await check('retries and concurrent requests create one enquiry and one durable intent', async () => {
    const input = makeInput()
    const receipts = await Promise.all([saveIntake(input, options), saveIntake(input, options)])
    assert.equal(receipts[0].id, receipts[1].id)
    assert.equal((await saveIntake(input, options)).id, receipts[0].id)
    assert.equal((await payload.find({ collection: 'contact-submissions', where: { requestId: { equals: input.requestId } } })).totalDocs, 1)
    const record = await doc(receipts[0].id)
    assert.equal(record.notificationStatus, 'pending')
    assert.equal(record.language, input.language)
    assert.equal(record.matterType, input.matterType)
    assert.equal(record.sourceUrl, options.attribution.sourceUrl)
    assert.equal(record.acceptLanguage, options.attribution.acceptLanguage)
    assert.equal(record.userAgent, options.attribution.userAgent)
    assert.equal(record.notificationEmail, settings.notificationEmail)
    assert.equal(record.status, 'new')
    await assert.rejects(saveIntake({ ...input, message: 'Changed uncertain retry' }, options), fail(409))
    await assert.rejects(saveIntake(input, { ...options, transport: async () => Response.json({ success: false }) }), fail(400))
  })
  await check('administrators cannot forge delivery state and editors cannot update private records', async () => {
    const saved = await create()
    await assert.rejects(payload.update({ collection: 'contact-submissions', id: saved.id, overrideAccess: false, user: editor, data: { status: 'closed' } }))
    await payload.update({ collection: 'contact-submissions', id: saved.id, overrideAccess: false, user: admin, data: { status: 'reviewed', notificationStatus: 'accepted', notificationEmail: 'forged@example.invalid', requestId: randomUUID() } })
    const record = await doc(saved.id)
    assert.equal(record.status, 'reviewed')
    assert.equal(record.notificationStatus, 'pending')
    assert.equal(record.notificationEmail, settings.notificationEmail)
  })
  const queued: { body: { id: number } }[] = []
  const sent: unknown[] = []
  const delivery = { D1: env.D1,
    CONTACT_NOTIFICATIONS: { sendBatch: async (batch: { body: { id: number } }[]) => { queued.push(...batch) } } as unknown as CloudflareEnv['CONTACT_NOTIFICATIONS'],
    EMAIL: { send: async (message: unknown) => { sent.push(message); return { messageId: 'local-accepted' } } } as CloudflareEnv['EMAIL'],
    EMAIL_FROM: 'sender@example.invalid', NEXT_PUBLIC_SITE_URL: 'http://localhost:8883' }
  await check('cron repairs undispatched intents using record IDs only', async () => {
    const count = await dispatchContactNotifications(delivery, new Date(Date.now() + 1000))
    assert.ok(count > 0)
    assert.equal(queued.length, count)
    assert.ok(queued.every(job => Number.isInteger(job.body.id) && Object.keys(job.body).length === 1 && job.body.id !== 1))
  })
  await check('concurrent deliveries send once, keep client details out of email and mark provider acceptance', async () => {
    const saved = await create()
    const before = sent.length
    const results = await Promise.all([deliverContactNotification(saved.id, delivery), deliverContactNotification(saved.id, delivery)])
    assert.ok(results.includes('accepted'))
    assert.equal(sent.length, before + 1)
    assert.doesNotMatch(JSON.stringify(sent.at(-1)), /PRIVATE|client@example|0900000000/)
    assert.match(JSON.stringify(sent.at(-1)), new RegExp('/admin/collections/contact-submissions/' + saved.id))
    assert.equal((await doc(saved.id)).notificationStatus, 'accepted')
    assert.equal((await doc(saved.id)).notificationMessageId, 'local-accepted')
    assert.equal(await deliverContactNotification(saved.id, delivery), 'ignored')
  })
  await check('temporary errors back off durably without leaking provider errors', async () => {
    const saved = await create()
    const now = new Date()
    const failing = { ...delivery, EMAIL: { send: async () => { throw { code: 'E_RATE_LIMIT_EXCEEDED', message: 'PRIVATE provider error' } } } as unknown as CloudflareEnv['EMAIL'] }
    assert.equal(await deliverContactNotification(saved.id, failing, now), 'retry')
    assert.equal((await doc(saved.id)).notificationFailure, 'E_RATE_LIMIT_EXCEEDED')
    assert.equal(await deliverContactNotification(saved.id, delivery, now), 'ignored')
    assert.equal(await deliverContactNotification(saved.id, delivery, new Date(now.getTime() + 61000)), 'accepted')
  })
  await check('administrator edits cannot roll back a concurrent completed notification', async () => {
    const saved = await create()
    const hooks = payload.collections['contact-submissions'].config.hooks.beforeChange
    const race = async ({ data }: { data: Record<string, unknown> }) => {
      assert.equal(await deliverContactNotification(saved.id, delivery), 'accepted')
      return data
    }
    hooks.push(race)
    try {
      await payload.update({ collection: 'contact-submissions', id: saved.id, overrideAccess: false, user: admin,
        data: { status: 'reviewed', notificationStatus: 'pending', notificationAttempts: 0 } })
    } finally { hooks.splice(hooks.indexOf(race), 1) }
    const record = await doc(saved.id)
    assert.equal(record.status, 'reviewed')
    assert.equal(record.notificationStatus, 'accepted')
    assert.equal(record.notificationAttempts, 1)
  })
  await check('permanent configuration failures require administrator retry and use corrected destination', async () => {
    const saved = await create()
    assert.equal(await deliverContactNotification(saved.id, { ...delivery, EMAIL_FROM: '' }), 'failed')
    await payload.updateGlobal({ slug: 'contact-settings', data: { notificationEmail: 'corrected@example.invalid' } })
    await payload.update({ collection: 'contact-submissions', id: saved.id, overrideAccess: false, user: admin, data: { retryNotification: true } })
    assert.equal((await doc(saved.id)).notificationEmail, 'corrected@example.invalid')
    assert.equal((await doc(saved.id)).notificationAttempts, 0)
    assert.equal(await deliverContactNotification(saved.id, delivery), 'accepted')
    await assert.rejects(payload.update({ collection: 'contact-submissions', id: saved.id, overrideAccess: false, user: admin, data: { retryNotification: true } }))
    await payload.updateGlobal({ slug: 'contact-settings', data: settings })
  })
  await check('expired delivery leases recover; attempt limits stop endless retries', async () => {
    const saved = await create()
    await env.D1.prepare("UPDATE contact_submissions SET notification_status='sending', notification_lease='lost', notification_lease_until='2000-01-01', notification_attempts=1 WHERE id=?").bind(saved.id).run()
    assert.equal(await deliverContactNotification(saved.id, delivery), 'accepted')
    const exhausted = await create()
    await env.D1.prepare("UPDATE contact_submissions SET notification_attempts=5 WHERE id=?").bind(exhausted.id).run()
    const before = sent.length
    assert.equal(await deliverContactNotification(exhausted.id, delivery), 'failed')
    assert.equal(sent.length, before)
  })
  await check('queue consumer retains work if durable storage is unavailable', async () => {
    let ack = 0, retry = 0
    const message = { body: { id: 2 }, ack: () => { ack++ }, retry: () => { retry++ } }
    const batch = { messages: [message] } as unknown as MessageBatch<{ id: number }>
    await consumeContactNotifications(batch, { ...delivery, D1: { prepare: () => { throw new Error('Unavailable') } } as unknown as D1Database })
    assert.equal(ack, 0); assert.equal(retry, 1)
  })
  assert.equal((await env.D1.prepare('PRAGMA foreign_key_check').all()).results.length, 0)
  mkdirSync(directory, { recursive: true })
  writeFileSync(path.join(directory, 'intake-evidence.json'), JSON.stringify({ checkedAt: new Date().toISOString(), passed, checks: evidence, localOnly: true, realEmailsSent: 0 }, null, 2))
  console.log('Intake state: ' + directory)
} finally { await disposeBindings() }
