import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { mkdirSync, writeFileSync } from 'node:fs'
import type { Publication } from '../src/payload-types.js'
import { fixture } from './worker-fixture.mjs'
import { verifyUserAccess } from './verify-user-access.mjs'
import { verifyPublicationMigration, verifyPublicationAccess } from './verify-publication.js'

const stateDirectory = path.join(process.env.LOCALAPPDATA || tmpdir(), 'Apolo', 'state', 'profile-worker-' + randomUUID().slice(0, 8))
delete process.env.CLOUDFLARE_ENV
Object.assign(process.env, {
  NODE_ENV: 'production', APOLO_LOCAL_TEST: 'true', CLOUDFLARE_REMOTE: 'false',
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false', APOLO_LOCAL_STATE: stateDirectory + '/v3',
  PAYLOAD_SECRET: fixture.secret, NEXT_PUBLIC_SITE_URL: 'http://localhost:8883',
})

function richText(text: string): NonNullable<Publication['content']> {
  return { root: { type: 'root', direction: null, format: '', indent: 0, version: 1, children: [
    { type: 'paragraph', direction: null, format: '', indent: 0, version: 1, children: [
      { type: 'text', text, detail: 0, format: 0, mode: 'normal', style: '', version: 1 },
    ] },
  ] } }
}

const { getBindings, disposeBindings } = await import('../src/lib/cloudflare.js')
let failed = false
try {
  // OpenNext preview initializes its default state, not Wrangler's --persist-to.
  // Initialize the tag cache in this isolated fixture before Worker acceptance.
  const bindings = await getBindings()
  assert.ok(bindings.NEXT_TAG_CACHE_D1, 'The isolated fixture needs a D1 tag-cache binding')
  await bindings.NEXT_TAG_CACHE_D1.prepare(
    'CREATE TABLE IF NOT EXISTS revalidations (tag TEXT NOT NULL, revalidatedAt INTEGER NOT NULL, stale INTEGER, expire INTEGER default NULL, UNIQUE(tag) ON CONFLICT REPLACE)',
  ).run()
  const { getPayload, createLocalReq } = await import('payload')
  const { default: config } = await import('../src/payload.config.js')
  const payload = await getPayload({ config })
  const { migrations } = await import('../src/migrations/index.js')
  assert.ok(migrations.length > 0)
  const args = { db: payload.db.drizzle, payload, req: await createLocalReq({}, payload) }
  for (const migration of migrations) {
    if (migration.name.endsWith('profile_publication_versions')) await verifyPublicationMigration(migration, args)
    else await migration.up(args)
  }
  const admin = await payload.create({ collection: 'users', data: {
    name: 'Local reviewer', email: fixture.email, password: fixture.password, role: 'admin',
  } })
  const login = await payload.login({ collection: 'users', data: { email: fixture.email, password: fixture.password } })
  assert.ok(login.user)
  assert.equal(login.user.id, admin.id)
  assert.ok(login.token)
  const editor = await verifyUserAccess(payload, admin)

  const image = Buffer.from(fixture.png, 'base64')
  const media = await payload.create({ collection: 'media', locale: 'vi', data: { alt: 'Ảnh thử nghiệm' },
    file: { data: image, name: 'local-original.png', mimetype: 'image/png', size: image.length } })
  const { R2 } = await getBindings()
  const original = await R2.get('local-original.png')
  assert.ok(original)
  assert.deepEqual(Buffer.from(await original.arrayBuffer()), image)
  await R2.put('local-legacy-og.png', image, { httpMetadata: { contentType: 'image/png' } })
  await payload.update({ collection: 'media', id: media.id, locale: 'en', data: {
    alt: 'Local English image', sizes: { og: { filename: 'local-legacy-og.png',
      width: 1200, height: 630, mimeType: 'image/png', filesize: image.length } },
  } })
  const edited = await payload.update({ collection: 'media', id: media.id, locale: 'vi', data: { alt: 'Ảnh đã sửa' } })
  assert.equal(edited.sizes?.og?.filename, 'local-legacy-og.png')
  assert.equal(edited.sizes?.og?.width, 1200)
  assert.match(edited.sizes?.og?.url || '', /local-legacy-og\.png/)
  assert.equal(new URL(edited.url || '').origin, 'http://localhost:8883')

  const area = await payload.create({ collection: 'practice-areas', locale: 'vi', data: {
    title: 'Lĩnh vực thử nghiệm', slug: 'local-practice', description: richText('Mô tả thử nghiệm'),
    featuredImage: media.id, keyStats: [{ label: 'Thử nghiệm', value: '1' }],
  } })
  const author = await payload.create({ collection: 'authors', locale: 'vi', data: {
    name: 'Tác giả thử nghiệm', slug: 'local-editorial', photo: media.id,
  } })
  const publication = await payload.create({ collection: 'publications', locale: 'vi', data: {
    _status: 'published', title: 'Bài viết thử nghiệm', slug: 'published-local', content: richText('Nội dung thử nghiệm tiếng Việt.'),
    excerpt: 'Tóm tắt thử nghiệm', category: 'analysis', publishedDate: '2026-10-17T00:00:00.000Z',
    featuredImage: media.id, practiceArea: area.id, author: author.id,
  } })
  await payload.update({ collection: 'publications', id: publication.id, locale: 'en', data: {
    _status: 'published', title: 'Local English publication', excerpt: 'Local English excerpt', content: richText('Local English publication body.'),
  } })
  const untranslated = await payload.create({ collection: 'publications', locale: 'vi', data: {
    _status: 'published', title: 'Bài chỉ có tiếng Việt', slug: 'vi-only-local', content: richText('Nội dung chỉ có tiếng Việt.'),
  } })
  const english = await payload.findByID({ collection: 'publications', id: publication.id,
    locale: 'en', fallbackLocale: false, overrideAccess: false, depth: 1 })
  assert.equal(english.title, 'Local English publication')
  assert.ok(JSON.stringify(english.content).includes('Local English publication body.'))
  assert.equal((await payload.findByID({ collection: 'publications', id: publication.id, locale: 'vi' })).title, 'Bài viết thử nghiệm')
  assert.equal(typeof english.featuredImage === 'object' && english.featuredImage?.id, media.id)
  const relations = await payload.findByID({ collection: 'publications', id: publication.id, depth: 1 })
  assert.equal(typeof relations.practiceArea === 'object' && relations.practiceArea?.id, area.id)
  assert.equal(typeof relations.author === 'object' && relations.author?.id, author.id)
  assert.ok(!(await payload.findByID({ collection: 'publications', id: untranslated.id,
    locale: 'en', fallbackLocale: false, overrideAccess: false })).title)
  await payload.create({ collection: 'pages', locale: 'vi', data: {
    title: 'Trang thử nghiệm', slug: 'local-page', content: richText('Nội dung trang'), heroImage: media.id, layout: { fixture: true },
  } })
  await payload.create({ collection: 'perspectives', locale: 'vi', data: {
    title: 'Quan điểm thử nghiệm', slug: 'local-perspective', content: richText('Quan điểm'), featuredImage: media.id,
  } })
  await payload.create({ collection: 'representative-matters', locale: 'vi', data: {
    title: 'Vụ việc thử nghiệm', slug: 'local-matter', practiceArea: area.id,
    challenge: richText('Thách thức'), approach: richText('Cách tiếp cận'), outcome: richText('Kết quả'), anonymized: true,
  } })
  await payload.create({ collection: 'credentials', locale: 'vi', data: { type: 'education', title: 'Chứng chỉ thử nghiệm', year: 2026 } })
  await payload.create({ collection: 'timeline-events', locale: 'vi', data: { year: 2026, title: 'Sự kiện thử nghiệm', type: 'career' } })
  await payload.updateGlobal({ slug: 'profile', data: { nameVi: 'Hồ sơ thử nghiệm', nameEn: 'Local profile', portrait: media.id } })
  await payload.updateGlobal({ slug: 'footer', locale: 'vi', data: { description: 'Chân trang thử nghiệm' } })
  await payload.updateGlobal({ slug: 'footer', locale: 'en', data: { description: 'Local English footer' } })
  assert.equal((await payload.findGlobal({ slug: 'footer', locale: 'vi', overrideAccess: false })).description, 'Chân trang thử nghiệm')

  await payload.updateGlobal({ slug: 'contact-settings', data: {
    enabled: true, turnstileSiteKey: '1x00000000000000000000AA', notificationEmail: 'staff@example.invalid',
    previewHostnames: ['example.com', 'localhost', '127.0.0.1'],
  } })
  const contact = await payload.create({ collection: 'contact-submissions', overrideAccess: false, user: admin, data: {
    name: 'Local contact', email: 'visitor@example.invalid', phone: '0900000000', matterType: 'civil',
    language: 'en', message: 'Disposable profile contact', status: 'new',
    sourceUrl: 'http://localhost:8883/en/contact', acceptLanguage: 'en', userAgent: 'local-fixture',
  } })
  assert.equal(contact.status, 'new')
  assert.equal(contact.language, 'en')
  assert.equal(contact.sourceUrl, 'http://localhost:8883/en/contact')
  await assert.rejects(payload.find({ collection: 'contact-submissions', overrideAccess: false }))
  await assert.rejects(payload.find({ collection: 'contact-submissions', overrideAccess: false, user: editor }))
  await assert.rejects(payload.update({ collection: 'contact-submissions', id: contact.id,
    overrideAccess: false, user: editor, data: { status: 'closed' } }))
  await payload.update({ collection: 'contact-submissions', id: contact.id,
    overrideAccess: false, user: admin, data: { status: 'reviewed' } })
  const publicationAccess = await verifyPublicationAccess(payload, admin, editor)
  const foreignKeys = await payload.db.drizzle.$client.prepare('PRAGMA foreign_key_check').all()
  assert.equal(foreignKeys.results.length, 0)
  mkdirSync(stateDirectory, { recursive: true })
  writeFileSync(stateDirectory + '/fixture.json', JSON.stringify({ stateDirectory,
    publicationAccess, publicationId: publication.id, untranslatedId: untranslated.id, mediaId: media.id }, null, 2) + '\n')
  console.log('PASS: D1 migrations, accounts, bilingual publications, relations, profile models, contact privacy, and R2 media')
  console.log('Preview state directory: ' + stateDirectory)
} catch (error) {
  failed = true
  console.error(error)
} finally {
  await disposeBindings()
}
process.exitCode = failed ? 1 : 0
