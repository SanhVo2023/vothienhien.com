import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectDomain, oauthToken} from './inspect-cloudflare-domain.mjs'

test('zone inspection makes only the scoped GET and returns no personal or secret fields', async () => {
  const id = 'a'.repeat(32), account = 'b'.repeat(32)
  let calls = 0
  const result = await inspectDomain('dummy_token', account, async (url, options) => {
    calls++
    assert.equal(url, 'https://api.cloudflare.com/client/v4/zones?name=vothienhien.com&match=all&per_page=50')
    assert.equal(options.method, 'GET'); assert.equal(options.redirect, 'error')
    return Response.json({success: true, result: [{id, name: 'vothienhien.com', status: 'active',
      account: {id: account, name: 'private account'}, owner: {email: 'private@example.invalid'},
      verification_key: 'private-verification'}], result_info: {total_pages: 1}})
  })
  assert.equal(calls, 1); assert.equal(result.zones[0].matchesConfiguredAccount, true)
  assert.ok(!JSON.stringify(result).includes('private')); assert.ok(!JSON.stringify(result).includes('dummy_token'))
})

test('lookup failures expose only numeric error codes, and an empty list is inconclusive', async () => {
  const failed = await inspectDomain('dummy', 'b'.repeat(32), async () =>
    Response.json({success: false, errors: [{code: 10000, message: 'sensitive detail'}]}, {status: 403}))
  assert.deepEqual(failed, {status: 'failed', httpStatus: 403, errorCodes: [10000]})
  const empty = await inspectDomain('dummy', 'b'.repeat(32), async () => Response.json({success: true, result: []}))
  assert.match(empty.interpretation, /does not prove/)
})

test('expired, ambiguous and unsupported credential formats are rejected without echoing tokens', () => {
  const valid = 'oauth_token = "dummy_token"\nexpiration_time = "2099-01-01T00:00:00Z"\n'
  assert.equal(oauthToken(valid, 0), 'dummy_token')
  assert.throws(() => oauthToken(valid + valid, 0), /unsupported_credential_store/)
  assert.throws(() => oauthToken(valid, Date.parse('2100-01-01')), /credential_expired/)
  assert.throws(() => oauthToken('oauth_token = "secret"\n'), /unsupported_credential_expiry/)
})

test('unexpected domains and incomplete results are rejected', async () => {
  await assert.rejects(inspectDomain('dummy', 'b'.repeat(32), async () =>
    Response.json({success: true, result: [{name: 'other.example'}]})), /unexpected_zone/)
  await assert.rejects(inspectDomain('dummy', 'b'.repeat(32), async () =>
    Response.json({success: true, result: [], result_info: {total_pages: 2}})), /incomplete_zone_response/)
})
