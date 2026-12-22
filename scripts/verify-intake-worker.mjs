import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { fixture } from './worker-fixture.mjs'

const base = new URL(process.argv[2] || 'http://localhost:8883')
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(base.hostname)) throw new Error('Local fixture runtime only')
const request = (route, options = {}) => fetch(new URL(route, base), { ...options, signal: AbortSignal.timeout(30000) })
const json = { 'Content-Type': 'application/json' }
const post = (route, body, headers = json) => request(route, { method: 'POST', headers, body: JSON.stringify(body) })
const input = { requestId: randomUUID(), token: 'XXXX.DUMMY.TOKEN.XXXX',
  name: 'Local Worker intake fixture', email: randomUUID() + '@example.invalid', phone: '0900000000',
  message: 'Disposable local verification only', matterType: 'corporate', language: 'en' }
assert.equal((await request('/api/globals/contact-settings')).status, 403)
assert.equal((await post('/api/contact-submissions', input)).status, 403)
assert.equal((await post('/api/contact', { ...input, token: '' })).status, 400)
assert.equal((await post('/api/contact', { ...input, extra: 'x'.repeat(33000) })).status, 413)
assert.equal((await request('/api/contact', { method: 'POST', body: 'text/plain' })).status, 415)
const response = await post('/api/contact', { ...input, notificationEmail: 'attacker@example.invalid', notificationStatus: 'accepted', status: 'closed' })
assert.equal(response.status, 201, await response.clone().text())
const receipt = await response.json()
assert.equal(receipt.success, true)
assert.ok(Number.isInteger(receipt.id))
assert.equal(response.headers.get('cache-control'), 'no-store')
const duplicate = await post('/api/contact', input)
assert.equal(duplicate.status, 200, await duplicate.clone().text())
assert.deepEqual(await duplicate.json(), receipt)
assert.equal((await post('/api/contact', { ...input, message: 'Changed after uncertain save' })).status, 409)
const login = await post('/api/users/login', { email: fixture.email, password: fixture.password })
assert.equal(login.status, 200)
const { token } = await login.json()
const auth = { ...json, Authorization: 'JWT ' + token }
const read = async () => {
  const response = await request('/api/contact-submissions/' + receipt.id, { headers: auth })
  assert.equal(response.status, 200)
  return response.json()
}
let record = await read()
assert.equal(record.status, 'new')
assert.equal(record.language, input.language)
assert.equal(record.matterType, input.matterType)
assert.equal(record.notificationEmail, 'staff@example.invalid')
assert.equal(record.requestId, input.requestId)
assert.equal((await (await request('/api/contact-submissions?where[requestId][equals]=' + input.requestId, { headers: auth })).json()).totalDocs, 1)
console.log('PASS: Worker validation, real Turnstile dummy-token verification, private settings, trusted routing and one saved receipt')
async function dispatchAndWait() {
  assert.equal((await request('/cdn-cgi/handler/scheduled?cron=' + encodeURIComponent('* * * * *'))).status, 200)
  for (let attempt = 0; attempt < 30; attempt++) {
    const value = await read()
    if (value.notificationStatus === 'failed') return value
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  throw new Error('Local Queue consumer did not record configuration failure')
}
record = await dispatchAndWait()
assert.equal(record.notificationFailure, 'configuration_missing')
assert.equal(record.notificationAttempts, 1)
assert.equal(record.message, input.message)
const retry = await request('/api/contact-submissions/' + receipt.id, { method: 'PATCH', headers: auth, body: JSON.stringify({ retryNotification: true }) })
assert.equal(retry.status, 200, await retry.clone().text())
record = await dispatchAndWait()
assert.equal(record.notificationAttempts, 1)
assert.equal(record.notificationFailure, 'configuration_missing')
const editorLogin = await post('/api/users/login', { email: 'editor@example.invalid', password: fixture.password })
assert.equal(editorLogin.status, 200)
const editorToken = (await editorLogin.json()).token
assert.equal((await request('/api/contact-submissions/' + receipt.id, { headers: { Authorization: 'JWT ' + editorToken } })).status, 403)
console.log('PASS: real Cron -> Queue -> durable failure, preserved enquiry, administrator retry and editor denial; no real email sent')
console.log(JSON.stringify({ receipt: receipt.id, notificationStatus: record.notificationStatus }))
