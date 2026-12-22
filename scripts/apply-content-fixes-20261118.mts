// Content fixes of 18/11/2026 for the release copy (Phase 1 launch brief).
// Run with Payload's CLI against a deliberately selected local state (APOLO_LOCAL_STATE),
// never against a remote database. Default is a read-only plan; pass `-- --apply` to write.
//
// Edits come from scripts/content-fixes-20261118.json:
//   edits:     exact text replacements in one locale of one publication. A `find` must occur
//              exactly once in that field; in rich text it may span inline formatting inside one
//              paragraph, heading, list item or quote. Text-node structure is kept; nodes and
//              blocks left empty by a deletion are removed.
//   unpublish: publications set back to draft (publication status is shared by both locales).
//   authors:   author fields to replace per locale.
import { readFileSync } from 'node:fs'
import type { Publication } from '../src/payload-types.js'

if (process.argv.slice(2).some(arg => arg !== '--apply')) throw new Error('Usage: payload run scripts/apply-content-fixes-20261118.mts [-- --apply]')
const apply = process.argv.includes('--apply')
if (!process.env.APOLO_LOCAL_STATE) throw new Error('Set APOLO_LOCAL_STATE to the release copy before running this script')

type Field = 'content' | 'title' | 'excerpt' | 'metaTitle' | 'metaDescription'
type Locale = 'vi' | 'en'
type Edit = { id: number; slug: string; locale: Locale; field: Field; find: string; replace: string; note?: string; wholeParagraph?: boolean }
type Fixes = {
  edits: Edit[]
  unpublish: { id: number; slug: string; reason: string }[]
  authors: { id: number; locale: Locale; data: { bio?: string; role?: string } }[]
}
type LexNode = { type?: string; text?: string; children?: LexNode[]; [key: string]: unknown }

const fixes = JSON.parse(readFileSync(new URL('./content-fixes-20261118.json', import.meta.url), 'utf8')) as Fixes
const BLOCKS = new Set(['paragraph', 'heading', 'listitem', 'quote'])
const NESTED = new Set(['paragraph', 'heading', 'listitem', 'quote', 'list'])

type Block = { node: LexNode; parent: LexNode }
function collectBlocks(node: LexNode, parent: LexNode | null, out: Block[]) {
  if (parent && node.type && BLOCKS.has(node.type)) out.push({ node, parent })
  for (const child of node.children ?? []) collectBlocks(child, node, out)
}
function textNodes(block: LexNode): { node: LexNode; parent: LexNode }[] {
  const out: { node: LexNode; parent: LexNode }[] = []
  const walk = (node: LexNode) => {
    for (const child of node.children ?? []) {
      if (child.type === 'text' && typeof child.text === 'string') out.push({ node: child, parent: node })
      else if (!(child.type && NESTED.has(child.type))) walk(child)
    }
  }
  walk(block)
  return out
}
const blockText = (block: LexNode) => textNodes(block).map(t => t.node.text).join('')

function editRichText(root: LexNode, find: string, replace: string, wholeParagraph: boolean): string {
  const blocks: Block[] = []
  collectBlocks(root, null, blocks)
  if (wholeParagraph) {
    // The find is a whole paragraph/heading/list item; it may also occur inside longer blocks.
    const whole = blocks.filter(b => blockText(b.node).trim() === find.trim())
    if (whole.length !== 1 || replace) return `whole paragraph found ${whole.length}x`
    whole[0].parent.children = (whole[0].parent.children ?? []).filter(child => child !== whole[0].node)
    return 'block removed'
  }
  const hits = blocks.filter(b => blockText(b.node).includes(find))
  const total = hits.reduce((n, b) => n + blockText(b.node).split(find).length - 1, 0)
  if (total !== 1) return `found ${total}x`
  const { node: block, parent } = hits[0]
  const segments = textNodes(block)
  const full = segments.map(s => s.node.text as string).join('')
  const start = full.indexOf(find)
  const end = start + find.length
  let offset = 0
  let inserted = false
  for (const segment of segments) {
    const text = segment.node.text as string
    const a = offset, b = offset + text.length
    offset = b
    if (b <= start || a >= end) continue
    const cutFrom = Math.max(start, a) - a, cutTo = Math.min(end, b) - a
    segment.node.text = text.slice(0, cutFrom) + (inserted ? '' : replace) + text.slice(cutTo)
    if (!inserted) segment.node.text = (segment.node.text as string).replace(/ {2,}/g, ' ')
    inserted = true
  }
  for (const segment of segments) {
    if (segment.node.text === '') segment.parent.children = (segment.parent.children ?? []).filter(child => child !== segment.node)
  }
  const remaining = textNodes(block)
  if (remaining.length) {
    remaining[0].node.text = (remaining[0].node.text as string).trimStart()
    const last = remaining[remaining.length - 1].node
    last.text = (last.text as string).trimEnd()
  }
  if (!blockText(block).trim()) {
    parent.children = (parent.children ?? []).filter(child => child !== block)
    return 'block removed'
  }
  return 'ok'
}

const { getPayload } = await import('payload')
const { default: config } = await import('../src/payload.config.js')
const { disposeBindings } = await import('../src/lib/cloudflare.js')
const report: Record<string, unknown>[] = []
let failures = 0
try {
  const payload = await getPayload({ config })
  const groups = new Map<string, Edit[]>()
  for (const edit of fixes.edits) {
    const key = `${edit.id}|${edit.locale}`
    groups.set(key, [...(groups.get(key) ?? []), edit])
  }
  for (const [key, edits] of groups) {
    const [idText, locale] = key.split('|') as [string, Locale]
    const id = Number(idText)
    const doc = await payload.findByID({ collection: 'publications', id, locale, fallbackLocale: false, depth: 0, overrideAccess: true })
    if (doc.slug !== edits[0].slug) throw new Error(`Record ${id} is ${doc.slug}, expected ${edits[0].slug}`)
    const content = doc.content ? JSON.parse(JSON.stringify(doc.content)) as { root: LexNode } : null
    const strings = { title: doc.title ?? '', excerpt: doc.excerpt ?? '', metaTitle: doc.meta?.title ?? '', metaDescription: doc.meta?.description ?? '' }
    const touched = new Set<Field>()
    for (const edit of edits) {
      let result: string
      if (edit.field === 'content') {
        result = content ? editRichText(content.root, edit.find, edit.replace, Boolean(edit.wholeParagraph)) : 'no content'
      } else {
        const value = strings[edit.field]
        const count = value.split(edit.find).length - 1
        result = count === 1 ? 'ok' : `found ${count}x`
        if (count === 1) strings[edit.field] = value.replace(edit.find, () => edit.replace).replace(/ {2,}/g, ' ').trim()
      }
      const ok = result === 'ok' || result === 'block removed'
      if (ok) touched.add(edit.field)
      else failures++
      report.push({ id, slug: doc.slug, locale, field: edit.field, result, find: edit.find.slice(0, 90) })
    }
    if (!touched.size) continue
    const data: Partial<Publication> = { _status: doc._status }
    if (touched.has('content')) data.content = content as Publication['content']
    if (touched.has('title')) data.title = strings.title
    if (touched.has('excerpt')) data.excerpt = strings.excerpt
    if (touched.has('metaTitle') || touched.has('metaDescription')) data.meta = { ...(doc.meta ?? {}), title: strings.metaTitle, description: strings.metaDescription }
    if (apply && !failures) {
      await payload.update({ collection: 'publications', id, locale, depth: 0, overrideAccess: true, data })
    }
  }
  for (const item of fixes.unpublish) {
    const doc = await payload.findByID({ collection: 'publications', id: item.id, depth: 0, overrideAccess: true })
    if (doc.slug !== item.slug) throw new Error(`Record ${item.id} is ${doc.slug}, expected ${item.slug}`)
    if (apply && !failures && doc._status !== 'draft') {
      await payload.update({ collection: 'publications', id: item.id, depth: 0, overrideAccess: true, data: { _status: 'draft' } })
    }
    report.push({ id: item.id, slug: doc.slug, action: apply && !failures ? 'unpublished' : 'unpublish', was: doc._status })
  }
  for (const item of fixes.authors) {
    const doc = await payload.findByID({ collection: 'authors', id: item.id, locale: item.locale, fallbackLocale: false, depth: 0, overrideAccess: true })
    if (apply && !failures) await payload.update({ collection: 'authors', id: item.id, locale: item.locale, depth: 0, overrideAccess: true, data: item.data })
    report.push({ author: doc.slug, locale: item.locale, fields: Object.keys(item.data), action: apply && !failures ? 'updated' : 'update' })
  }
  const published = await payload.count({ collection: 'publications', overrideAccess: true, where: { _status: { equals: 'published' } } })
  console.log(JSON.stringify(report, null, 1))
  console.log(JSON.stringify({ mode: apply ? 'apply' : 'plan', edits: fixes.edits.length, failures, written: apply && !failures, unpublish: fixes.unpublish.length, publishedNow: published.totalDocs }))
  if (failures) process.exitCode = 1
} finally { await disposeBindings() }
