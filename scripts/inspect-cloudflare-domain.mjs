// Owner-run only. Reads this project's zone metadata; never alters Cloudflare.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const domain = 'vothienhien.com'
const identifier = /^[a-f0-9]{32}$/

export function oauthToken(text, now = Date.now()) {
  // Deliberately support only Wrangler's existing default plaintext store.
  // Other storage formats require the owner to supply CLOUDFLARE_API_TOKEN.
  const tokens = [...text.matchAll(/^oauth_token\s*=\s*"([A-Za-z0-9._~-]+)"\s*$/gm)]
  const expiry = [...text.matchAll(/^expiration_time\s*=\s*"([^"\r\n]+)"\s*$/gm)]
  assert.equal(tokens.length, 1, 'unsupported_credential_store')
  assert.equal(expiry.length, 1, 'unsupported_credential_expiry')
  assert.ok(Date.parse(expiry[0][1]) > now + 30000, 'credential_expired')
  return tokens[0][1]
}

export async function inspectDomain(token, configuredAccount, fetcher = fetch) {
  assert.match(token, /^[A-Za-z0-9._~-]+$/, 'invalid_credential')
  assert.match(configuredAccount, identifier, 'invalid_configured_account')
  const response = await fetcher('https://api.cloudflare.com/client/v4/zones?name=' + domain + '&match=all&per_page=50', {
    method: 'GET', redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: {Authorization: 'Bearer ' + token, Accept: 'application/json'},
  })
  const body = await response.json()
  if (!response.ok || body.success !== true) {
    return {status: 'failed', httpStatus: response.status,
      errorCodes: (body.errors || []).map(e => e.code).filter(Number.isSafeInteger)}
  }
  assert.ok(Array.isArray(body.result), 'invalid_zone_response')
  assert.ok((body.result_info?.total_pages ?? 1) <= 1, 'incomplete_zone_response')
  const zones = body.result.map(zone => {
    assert.equal(zone.name, domain, 'unexpected_zone')
    assert.match(zone.id, identifier, 'invalid_zone_id')
    assert.match(zone.account?.id, identifier, 'invalid_account_id')
    assert.ok(['initializing', 'pending', 'active', 'moved', 'deleted', 'deactivated'].includes(zone.status), 'unknown_zone_status')
    return {id: zone.id, domain, status: zone.status, account: zone.account.id,
      matchesConfiguredAccount: zone.account.id === configuredAccount}
  })
  return {status: 'done', domain, configuredAccount, zones,
    interpretation: zones.length ? 'Visible zone ownership only; no deployment or sender access verified.'
      : 'No matching zone is visible to this credential; this does not prove the domain is absent from Cloudflare.'}
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let stage = 'configuration'
  try {
    assert.equal(process.argv.length, 2, 'arguments_not_supported')
    const root = path.resolve(import.meta.dirname, '..')
    assert.equal(await readFile(path.join(root, 'package.json'), 'utf8').then(s => JSON.parse(s).name), domain)
    const config = JSON.parse(await readFile(path.join(root, 'wrangler.jsonc'), 'utf8'))
    stage = 'credential'
    let token = process.env.CLOUDFLARE_API_TOKEN
    if (!token) {
      assert.equal(process.platform, 'win32', 'unsupported_credential_location')
      assert.ok(process.env.APPDATA, 'missing_appdata')
      token = oauthToken(await readFile(path.join(process.env.APPDATA, 'xdg.config/.wrangler/config/default.toml'), 'utf8'))
    }
    stage = 'zone_lookup'
    const result = await inspectDomain(token, config.account_id)
    console.log(JSON.stringify({...result, checkedAt: new Date().toISOString(), sourceWrites: false}))
    if (result.status !== 'done') process.exitCode = 1
  } catch (error) {
    // Never print raw errors, responses, configuration, or credentials.
    const known = ['credential_expired', 'unsupported_credential_store', 'unsupported_credential_expiry']
    console.error(JSON.stringify({status: 'failed', stage,
      reason: known.find(code => error?.message?.startsWith(code)) || 'inspection_failed',
      sourceWrites: false}))
    process.exitCode = 1
  }
}
