import assert from 'node:assert/strict'
import type { Payload } from 'payload'
import type { MigrateUpArgs, MigrateDownArgs } from '@payloadcms/db-d1-sqlite'
import type { User } from '../src/payload-types'
import { importLegacyPublications, legacyBody } from './legacy-publications'
import snapshot from './legacy-publications.json'

export async function verifyPublicationMigration(migration: { up: (args: MigrateUpArgs) => Promise<void>; down: (args: MigrateDownArgs) => Promise<void> }, args: MigrateUpArgs) {
  const client = args.db.$client
  await client.prepare("INSERT INTO publications (id, slug, category) VALUES (900, 'migration-legacy-private', 'analysis')").run()
  for (const locale of ['vi', 'en']) {
    await client.prepare('INSERT INTO publications_locales (title, content, excerpt, _locale, _parent_id) VALUES (?, ?, ?, ?, 900)')
      .bind('PRIVATE migrated ' + locale, JSON.stringify(legacyBody(['PRIVATE migration body ' + locale])), 'Original excerpt ' + locale, locale).run()
  }
  const before = await client.prepare('SELECT * FROM publications_locales WHERE _parent_id = 900 ORDER BY _locale').all()
  // Prove that an interrupted upgrade rolls back its schema and data changes.
  const broken = { ...args, db: { $client: {
    prepare: (statement: string) => client.prepare(statement),
    batch: (statements: Parameters<typeof client.batch>[0]) => client.batch([...statements, client.prepare('SELECT * FROM intentionally_missing_publication_table')]),
  } } } as unknown as MigrateUpArgs
  await assert.rejects(migration.up(broken))
  const absent = await client.prepare("SELECT name FROM sqlite_master WHERE name = '_publications_v'").all()
  assert.equal(absent.results.length, 0)
  await migration.up(args)
  assert.deepEqual((await client.prepare('SELECT * FROM publications_locales WHERE _parent_id = 900 ORDER BY _locale').all()).results, before.results)
  const parent = await client.prepare('SELECT id, slug, _status FROM publications WHERE id = 900').first()
  assert.deepEqual(parent, { id: 900, slug: 'migration-legacy-private', _status: 'draft' })
  const versions = await client.prepare('SELECT parent_id, version__status, latest FROM _publications_v WHERE parent_id = 900').all()
  assert.deepEqual(versions.results, [{ parent_id: 900, version__status: 'draft', latest: 1 }])
  assert.equal((await client.prepare('SELECT * FROM _publications_v_locales').all()).results.length, 2)
  await assert.rejects(migration.down(args), /rollback is blocked/)
  console.log('PASS: atomic additive migration, legacy locale preservation, private version backfill and guarded rollback')
}

export async function verifyPublicationAccess(payload: Payload, admin: User, editor: User) {
  const migrated = await payload.findByID({ collection: 'publications', id: 900, locale: 'en', draft: true, user: admin, overrideAccess: false })
  assert.equal(migrated.title, 'PRIVATE migrated en')
  await assert.rejects(payload.findByID({ collection: 'publications', id: 900, overrideAccess: false }))

  const privateDoc = await payload.create({ collection: 'publications', locale: 'vi', user: editor, overrideAccess: false,
    data: { slug: 'private-local-draft', title: 'PRIVATE Vietnamese draft', content: legacyBody(['PRIVATE Vietnamese draft body']) } })
  assert.equal(privateDoc._status, 'draft')
  await payload.update({ collection: 'publications', id: privateDoc.id, locale: 'en', user: editor, overrideAccess: false,
    data: { title: 'PRIVATE English draft', content: legacyBody(['PRIVATE English draft body']), _status: 'draft' } })
  const working = await payload.create({ collection: 'publications', locale: 'vi', user: editor, overrideAccess: false,
    data: { slug: 'working-copy-local', title: 'Public Vietnamese version', content: legacyBody(['Public Vietnamese body']), _status: 'published' } })
  await payload.update({ collection: 'publications', id: working.id, locale: 'en', user: editor, overrideAccess: false,
    data: { title: 'Public English version', content: legacyBody(['Public English body']), _status: 'published' } })
  await payload.update({ collection: 'publications', id: working.id, locale: 'en', draft: true, user: editor, overrideAccess: false,
    data: { title: 'PRIVATE newer English draft', content: legacyBody(['PRIVATE working body']), _status: 'draft' } })

  for (const locale of ['vi', 'en'] as const) {
    for (const draft of [false, true]) {
      const visible = await payload.find({ collection: 'publications', locale, draft, overrideAccess: false, pagination: false })
      assert.ok(visible.docs.every(doc => doc._status === 'published'))
      assert.doesNotMatch(JSON.stringify(visible.docs), /PRIVATE/)
      await assert.rejects(payload.findByID({ collection: 'publications', id: privateDoc.id, locale, draft, overrideAccess: false }))
    }
    assert.equal((await payload.findByID({ collection: 'publications', id: working.id, locale, overrideAccess: false })).title,
      locale === 'vi' ? 'Public Vietnamese version' : 'Public English version')
  }
  assert.equal((await payload.findByID({ collection: 'publications', id: working.id, locale: 'en', draft: true, user: editor, overrideAccess: false })).title, 'PRIVATE newer English draft')
  await assert.rejects(payload.findVersions({ collection: 'publications', overrideAccess: false }))
  assert.ok((await payload.findVersions({ collection: 'publications', overrideAccess: false, user: editor })).docs.length > 0)
  await assert.rejects(payload.create({ collection: 'publications', overrideAccess: false, data: { title: 'Anonymous', slug: 'anonymous', _status: 'published' } }))
  await assert.rejects(payload.update({ collection: 'publications', id: privateDoc.id, overrideAccess: false, data: { _status: 'published' } }))
  await assert.rejects(payload.delete({ collection: 'publications', id: privateDoc.id, overrideAccess: false }))
  await assert.rejects(payload.create({ collection: 'publications', overrideAccess: false, user: editor, data: { title: 'Missing URL' }, draft: true }))

  const planned = await importLegacyPublications(payload, admin)
  assert.equal(planned.filter(item => item.action === 'create-draft').length, 6)
  const imported = await importLegacyPublications(payload, admin, true)
  assert.equal(imported.filter(item => item.action === 'created-draft').length, 6)
  const repeated = await importLegacyPublications(payload, admin, true)
  assert.equal(repeated.filter(item => item.action === 'skip-existing').length, 6)
  for (const row of imported) {
    const original = snapshot.articles[row.slug as keyof typeof snapshot.articles]
    for (const locale of ['vi', 'en'] as const) {
      const article = await payload.findByID({ collection: 'publications', id: row.id!, locale, draft: true, user: admin, overrideAccess: false })
      assert.equal(article._status, 'draft')
      assert.equal(article.title, original[locale].title)
      assert.deepEqual(article.content, legacyBody(original[locale].content))
    }
  }
  await assert.rejects(importLegacyPublications(payload, editor, true))
  const legacy = imported[0]
  await payload.update({ collection: 'publications', id: legacy.id!, user: editor, overrideAccess: false, data: { _status: 'published' } })
  assert.equal((await payload.findByID({ collection: 'publications', id: legacy.id!, locale: 'en', overrideAccess: false })).title,
    snapshot.articles[legacy.slug as keyof typeof snapshot.articles].en.title)
  console.log('PASS: public/draft/version access, approved revision isolation, six bilingual legacy imports and repeat safety')
  return { privateId: privateDoc.id, workingId: working.id, legacyId: legacy.id!, legacySlug: legacy.slug, legacyEnglishSlug: snapshot.englishAliases[legacy.slug as keyof typeof snapshot.englishAliases],
    privateLegacySlugs: imported.slice(1).map(row => ({ vi: row.slug, en: snapshot.englishAliases[row.slug as keyof typeof snapshot.englishAliases] })) }
}
