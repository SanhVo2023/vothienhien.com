import type { Payload } from 'payload'
import type { Publication, User } from '../src/payload-types'
import snapshot from './legacy-publications.json'

export function legacyBody(paragraphs: string[]): NonNullable<Publication['content']> {
  return { root: { type: 'root', direction: null, format: '', indent: 0, version: 1,
    children: paragraphs.map(text => ({ type: 'paragraph', direction: null, format: '', indent: 0, version: 1,
      children: [{ type: 'text', text, detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
    })),
  } }
}

type ImportResult = { slug: string; action: 'create-draft' | 'created-draft' | 'skip-existing' | 'alias-conflict'; id?: number }

// The default is a read-only plan. Existing records are never overwritten or
// published. A source import must reconcile conflicts separately.
export async function importLegacyPublications(payload: Payload, user: User, apply = false): Promise<ImportResult[]> {
  if (user.role !== 'admin') throw new Error('Legacy import requires an administrator')
  const result: ImportResult[] = []
  for (const [slug, article] of Object.entries(snapshot.articles)) {
    const alias = snapshot.englishAliases[slug as keyof typeof snapshot.englishAliases]
    const found = await payload.find({ collection: 'publications', overrideAccess: false, user,
      where: { slug: { in: [slug, alias] } }, limit: 2, depth: 0 })
    if (found.docs.length) {
      result.push({ slug, action: found.docs.some(doc => doc.slug === alias) ? 'alias-conflict' : 'skip-existing', id: found.docs[0].id })
      continue
    }
    if (!apply) { result.push({ slug, action: 'create-draft' }); continue }
    const category = article.en.category.toLowerCase() as NonNullable<Publication['category']>
    if (!['analysis', 'guide', 'commentary', 'case-study'].includes(category)) throw new Error('Unknown legacy category')
    const [day, month, year] = article.vi.date.split('/')
    const viListing = snapshot.archiveEntries.vi.find(item => item.slug === slug)
    const enListing = snapshot.archiveEntries.en.find(item => item.slug === alias)
    const created = await payload.create({ collection: 'publications', locale: 'vi', overrideAccess: false, user,
      data: { slug, title: article.vi.title, content: legacyBody(article.vi.content),
        excerpt: viListing?.excerpt || article.vi.content[0], category,
        publishedDate: `${year}-${month}-${day}T00:00:00.000Z`, _status: 'draft' } })
    await payload.update({ collection: 'publications', id: created.id, locale: 'en', overrideAccess: false, user,
      data: { title: article.en.title, content: legacyBody(article.en.content),
        excerpt: enListing?.excerpt || article.en.content[0], _status: 'draft' } })
    result.push({ slug, action: 'created-draft', id: created.id })
  }
  return result
}
