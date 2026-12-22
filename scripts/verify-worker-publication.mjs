import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

export async function verifyWorkerPublication({ request, state, headers }) {
  const access = state.publicationAccess
  assert.ok(access, 'Use a fixture created with publication access checks')
  const text = async route => {
    const response = await request(route)
    assert.equal(response.status, 200, route)
    return response.text()
  }
  const patch = async (id, data, query = '') => {
    const response = await request('/api/publications/' + id + query, {
      method: 'PATCH', headers, body: JSON.stringify(data),
    })
    assert.equal(response.status, 200, await response.text())
  }
  const routes = slug => ['/vi/bai-viet-chuyen-mon/' + slug, '/en/legal-insights/' + slug]
  const surfaces = ['/vi', '/en', '/vi/bai-viet-chuyen-mon', '/en/legal-insights', '/sitemap.xml']
  for (const locale of ['vi', 'en']) {
    for (const draft of ['false', 'true']) {
      const response = await request('/api/publications?limit=100&locale=' + locale + '&draft=' + draft)
      assert.equal(response.status, 200)
      const result = await response.json()
      assert.ok(result.docs.every(doc => doc._status === 'published'))
      assert.doesNotMatch(JSON.stringify(result.docs), /PRIVATE/)
      assert.equal((await request('/api/publications/' + access.privateId + '?draft=' + draft + '&locale=' + locale)).status, 404)
    }
  }
  assert.ok([401, 403].includes((await request('/api/publications/versions')).status))
  const staffVersion = await request('/api/publications/' + access.workingId + '?draft=true&locale=en', { headers })
  assert.equal(staffVersion.status, 200)
  assert.equal((await staffVersion.json()).title, 'PRIVATE newer English draft')
  assert.match(await text('/en/legal-insights/working-copy-local'), /Public English version/)
  for (const route of [...surfaces, ...routes('published-local')]) assert.doesNotMatch(await text(route), /PRIVATE/)
  for (const slugs of access.privateLegacySlugs) {
    assert.equal((await request('/vi/bai-viet-chuyen-mon/' + slugs.vi)).status, 404)
    assert.equal((await request('/en/legal-insights/' + slugs.en)).status, 404)
  }
  const legacyRoutes = ['/vi/bai-viet-chuyen-mon/' + access.legacySlug, '/en/legal-insights/' + access.legacyEnglishSlug]
  for (const route of legacyRoutes) await text(route)
  try {
    await patch(access.legacyId, { _status: 'draft' })
    for (const route of legacyRoutes) assert.equal((await request(route)).status, 404, 'Withdrawn legacy URL: ' + route)
    for (const draft of ['false', 'true']) {
      assert.equal((await request('/api/publications/' + access.legacyId + '?draft=' + draft)).status, 404,
        'Withdrawn article must stay private when draft=' + draft)
      const response = await request('/api/publications?draft=' + draft + '&where[id][equals]=' + access.legacyId)
      assert.equal(response.status, 200)
      assert.equal((await response.json()).docs.length, 0)
    }
    for (const route of surfaces) {
      const html = await text(route)
      assert.ok(!html.includes(access.legacySlug) && !html.includes(access.legacyEnglishSlug), 'Withdrawn link remains on ' + route)
    }
  } finally {
    await patch(access.legacyId, { _status: 'published' })
  }
  for (const route of legacyRoutes) await text(route)
  console.log('PASS: anonymous REST/draft/version isolation and immediate withdrawal of both legacy URLs, cards and sitemap')

  const slug = 'publication-lifecycle-' + randomUUID()
  const ids = []
  const create = async data => {
    const response = await request('/api/publications?locale=vi', { method: 'POST', headers, body: JSON.stringify(data) })
    assert.equal(response.status, 201, await response.clone().text())
    const doc = (await response.json()).doc
    ids.push(doc.id)
    return doc.id
  }
  try {
    const id = await create({ slug, title: 'PRIVATE new draft', publishedDate: '2026-10-19T00:00:00Z' })
    await patch(id, { title: 'PRIVATE new English draft', _status: 'draft' }, '?locale=en')
    for (const route of routes(slug)) assert.equal((await request(route)).status, 404)
    await patch(id, { title: 'Approved Vietnamese article', _status: 'published' }, '?locale=vi')
    await patch(id, { title: 'Approved English article', _status: 'published' }, '?locale=en')
    assert.match(await text(routes(slug)[0]), /Approved Vietnamese article/)
    assert.match(await text(routes(slug)[1]), /Approved English article/)
    await patch(id, { title: 'PRIVATE unfinished revision', _status: 'draft' }, '?locale=en&draft=true')
    assert.match(await text(routes(slug)[1]), /Approved English article/)
    assert.doesNotMatch(await text(routes(slug)[1]), /PRIVATE/)
    await patch(id, { title: 'Approved revised English article', _status: 'published' }, '?locale=en&draft=true')
    assert.match(await text(routes(slug)[1]), /Approved revised English article/)
    await patch(id, { _status: 'draft' })
    for (const route of routes(slug)) assert.equal((await request(route)).status, 404)
    for (const route of surfaces) assert.ok(!(await text(route)).includes(slug), route)
    await patch(id, { _status: 'published' })
    for (const route of routes(slug)) await text(route)
    assert.equal((await request('/api/publications/' + id, { method: 'DELETE', headers })).status, 200)
    ids.splice(ids.indexOf(id), 1)
    for (const route of routes(slug)) assert.equal((await request(route)).status, 404)

    // More than one page, with the filter applied before pagination.
    const prefix = 'pagination-' + randomUUID() + '-'
    for (let i = 0; i < 13; i++) {
      const pagingId = await create({ slug: prefix + i, title: 'Paging VI ' + i, category: 'case-study',
        publishedDate: '2020-01-01T00:00:00Z', _status: 'published' })
      await patch(pagingId, { title: 'Paging EN ' + i, _status: 'published' }, '?locale=en')
    }
    const slugsOn = html => new Set([...html.matchAll(new RegExp('href="/en/legal-insights/(' + prefix + '\\d+)"', 'g'))].map(match => match[1]))
    const first = slugsOn(await text('/en/legal-insights?cat=case-study'))
    const second = slugsOn(await text('/en/legal-insights?cat=case-study&page=2'))
    const clamped = slugsOn(await text('/en/legal-insights?cat=case-study&page=999'))
    assert.equal(first.size, 12)
    assert.equal(second.size, 1)
    assert.equal(new Set([...first, ...second]).size, 13)
    assert.deepEqual(clamped, second)
    console.log('PASS: draft/publish/revise/withdraw/republish/delete lifecycle and filtered 12-per-page pagination')
  } finally {
    for (const id of ids) assert.equal((await request('/api/publications/' + id, { method: 'DELETE', headers })).status, 200)
  }
}
