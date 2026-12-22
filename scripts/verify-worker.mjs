import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { fixture } from './worker-fixture.mjs'
import { verifyWorkerPublication } from './verify-worker-publication.mjs'

const base = new URL(process.argv[2] || 'http://localhost:8883')
assert.ok(base.protocol === 'http:' && base.hostname === 'localhost',
  'Use http://localhost for the build, preview and tests; Next.js normalizes loopback IPs before localized rewrites')
const stateDirectory = path.resolve(process.argv[3] || '')
assert.ok(stateDirectory.startsWith(path.resolve('.wrangler/integration') + path.sep) || stateDirectory.startsWith(path.join(process.env.LOCALAPPDATA || tmpdir(), 'Apolo', 'state') + path.sep), 'Pass the isolated fixture state directory')
const state = JSON.parse(readFileSync(path.join(stateDirectory, 'fixture.json'), 'utf8'))
const request = (route, options = {}) => fetch(new URL(route, base), { redirect: 'error', ...options, signal: AbortSignal.timeout(120000) })
for (const [route, locale, content] of [
  ['/vi', 'vi', 'Chân trang thử nghiệm'], ['/en', 'en', 'Local English footer'],
  ['/vi/lien-he', 'vi', null], ['/en/contact', 'en', null],
  ['/vi/bai-viet-chuyen-mon/published-local', 'vi', 'Nội dung thử nghiệm tiếng Việt.'],
  ['/en/legal-insights/published-local', 'en', 'Local English publication body.'],
]) {
  const response = await request(route)
  assert.equal(response.status, 200, route)
  const html = await response.text()
  assert.ok(html.includes('lang="' + locale + '"'), route)
  assert.match(html, /name="robots" content="noindex/)
  assert.ok(!html.includes('/_vercel/insights'))
  if (content) assert.ok(html.includes(content), route)
}
assert.equal((await request('/vi/bai-viet-chuyen-mon/nonexistent-local')).status, 404)
const untranslated = await request('/en/legal-insights/vi-only-local', { redirect: 'manual' })
assert.equal(untranslated.status, 308)
assert.equal(new URL(untranslated.headers.get('location'), base).pathname, '/vi/bai-viet-chuyen-mon/vi-only-local')
const listing = await (await request('/en/legal-insights')).text()
assert.ok(listing.includes('Local English publication'))
assert.ok(!listing.includes('vi-only-local'), 'English listing must exclude untranslated publications')
const home = await (await request('/en')).text()
assert.ok(home.includes('Local English publication'), 'Homepage must use CMS publications')
assert.ok(!home.includes('vi-only-local'), 'Homepage must exclude untranslated publications')
const sitemap = await (await request('/sitemap.xml')).text()
assert.ok(sitemap.includes('/vi/bai-viet-chuyen-mon/vi-only-local'))
assert.ok(!sitemap.includes('/en/legal-insights/vi-only-local'))
assert.ok(sitemap.includes('/en/legal-insights/published-local'))
assert.match(await (await request('/robots.txt')).text(), /Disallow: \/\s/)
assert.equal((await request('/admin/login')).status, 200)
for (const route of ['/admin/help', '/staff-help']) {
  for (const headers of [{}, { Cookie: 'vth_help_auth=1' }]) {
    const help = await request(route, { headers })
    assert.equal(help.status, 200)
    const html = await help.text()
    assert.ok(html.includes('/admin/login?redirect='))
    assert.ok(!html.includes('Hướng dẫn đăng bài viết trên hệ thống CMS'))
  }
}
console.log('PASS: bilingual public routes, translation fallback, preview SEO, and staff help')

for (const filename of ['local-original.png', 'local-legacy-og.png']) {
  const response = await request('/api/media/file/' + filename)
  assert.equal(response.status, 200)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), Buffer.from(fixture.png, 'base64'))
}
const mediaResponse = await request('/api/media/' + state.mediaId)
assert.equal(mediaResponse.status, 200)
const media = await mediaResponse.json()
assert.equal(new URL(media.url).origin, base.origin)
const optimized = await request('/_next/image?url=' + encodeURIComponent(media.url) + '&w=64&q=75')
assert.equal(optimized.status, 200)
assert.match(optimized.headers.get('content-type') || '', /^image\//)
console.log('PASS: original and imported R2 media, Cloudflare image delivery')

const name = 'Local profile contact ' + randomUUID()
const sourceUrl = new URL('/en/contact', base).href
const submission = await request('/api/contact', { method: 'POST',
  headers: { 'Content-Type': 'application/json', Referer: sourceUrl, 'Accept-Language': 'en-CA', 'User-Agent': 'local-worker-fixture' },
  body: JSON.stringify({ requestId: randomUUID(), token: 'XXXX.DUMMY.TOKEN.XXXX', name, email: 'visitor@example.invalid', phone: '0900000000', language: 'en',
    matterType: 'corporate', message: 'Local profile question.' }),
})
assert.equal(submission.status, 201, await submission.clone().text())
const saved = await submission.json()
assert.equal(saved.success, true)
assert.ok(Number.isInteger(saved.id) && saved.id > 0)
assert.equal((await request('/api/contact', { method: 'POST', body: 'null' })).status, 415)
assert.ok([401, 403].includes((await request('/api/contact-submissions')).status))
async function login(email) {
  const response = await request('/api/users/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: fixture.password }) })
  assert.equal(response.status, 200)
  const result = await response.json()
  assert.ok(result.token)
  return { token: result.token, id: result.user.id }
}
const admin = await login(fixture.email)
const headers = { Authorization: 'JWT ' + admin.token, 'Content-Type': 'application/json' }
const uploadForm = new FormData()
uploadForm.set('_payload', JSON.stringify({ alt: 'Local Worker API upload' }))
uploadForm.set('file', new Blob([Buffer.from(fixture.png, 'base64')], { type: 'image/png' }),
  'worker-upload-' + randomUUID() + '.png')
const upload = await request('/api/media?locale=vi', {
  method: 'POST', headers: { Authorization: headers.Authorization }, body: uploadForm,
})
assert.equal(upload.status, 201, 'Multipart media creation must work inside the Worker')
const uploaded = (await upload.json()).doc
assert.ok(uploaded.id)
assert.equal(new URL(uploaded.url).origin, base.origin)
try {
  const downloaded = await request(uploaded.url)
  assert.equal(downloaded.status, 200)
  assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()), Buffer.from(fixture.png, 'base64'))
  const transformed = await request('/_next/image?url=' + encodeURIComponent(uploaded.url) + '&w=64&q=75')
  assert.equal(transformed.status, 200)
  assert.match(transformed.headers.get('content-type') || '', /^image\//)
} finally {
  assert.equal((await request('/api/media/' + uploaded.id, { method: 'DELETE', headers })).status, 200)
}
assert.equal((await request(uploaded.url)).status, 404)
console.log('PASS: multipart Worker upload, original/optimized delivery, and deletion')
const recordResponse = await request('/api/contact-submissions/' + saved.id, { headers })
assert.equal(recordResponse.status, 200)
const record = await recordResponse.json()
for (const [key, value] of Object.entries({ name, language: 'en', matterType: 'corporate', sourceUrl,
  acceptLanguage: 'en-CA', userAgent: 'local-worker-fixture', status: 'new' })) assert.equal(record[key], value, key)
const editor = await login('editor@example.invalid')
const editorHeaders = { Authorization: 'JWT ' + editor.token, 'Content-Type': 'application/json' }
for (const staffHeaders of [headers, editorHeaders]) {
  const help = await request('/admin/help', { headers: staffHeaders })
  assert.equal(help.status, 200)
  assert.ok((await help.text()).includes('Hướng dẫn đăng bài viết trên hệ thống CMS'))
}
assert.ok([401, 403].includes((await request('/api/contact-submissions', { headers: editorHeaders })).status))
assert.ok([403, 404].includes((await request('/api/users/' + admin.id, { method: 'PATCH', headers: editorHeaders,
  body: JSON.stringify({ email: 'hijack@example.invalid' }) })).status))
console.log('PASS: confirmed private contact attribution and editor account boundaries')

async function eventuallyContains(route, text) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const response = await request(route)
    assert.equal(response.status, 200)
    if ((await response.text()).includes(text)) return
    await new Promise(resolve => setTimeout(resolve, 300))
  }
  assert.fail('CMS edits did not reach ' + route)
}
const title = 'Updated English publication ' + randomUUID()
assert.equal((await request('/api/publications/' + state.publicationId + '?locale=en', {
  method: 'PATCH', headers, body: JSON.stringify({ title, _status: 'published' }),
})).status, 200)
await eventuallyContains('/en/legal-insights/published-local', title)
await eventuallyContains('/en', title)
assert.ok((await (await request('/vi/bai-viet-chuyen-mon/published-local')).text()).includes('Bài viết thử nghiệm'))
const footer = 'Updated English footer ' + randomUUID()
assert.equal((await request('/api/globals/footer?locale=en', { method: 'POST', headers,
  body: JSON.stringify({ description: footer }) })).status, 200)
await eventuallyContains('/en', footer)
assert.ok((await (await request('/vi')).text()).includes('Chân trang thử nghiệm'))
console.log('PASS: publication and footer cache updates preserve the other locale')
await verifyWorkerPublication({ request, state, headers: editorHeaders })
