import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Request } from '@ghostery/adblocker'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { downloadFilters, readFilters } from '../../src/privacy/adblock/filter-lists'

let dir: string
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), 'zypher-filters-'))))
afterEach(() => {
  vi.unstubAllGlobals()
  rmSync(dir, { recursive: true, force: true })
})

const script = (host: string) =>
  Request.fromRawDetails({ url: `https://${host}/x.js`, sourceUrl: 'https://page.test/', type: 'script' })

function serveLists(easyPrivacyStatus = 200): void {
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.endsWith('easylist.txt')) return new Response('||ads.test^')
    if (url.endsWith('easyprivacy.txt')) return new Response('||track.test^', { status: easyPrivacyStatus })
    return new Response(url.endsWith('.json') ? '{"redirects":[],"scriptlets":[]}' : '')
  })
}

it('downloads, labels trackers, and reads the saved copy back', async () => {
  serveLists()
  await downloadFilters(dir)
  const saved = (await readFilters(dir))!
  expect(saved.blocker.match(script('ads.test')).match).toBe(true)
  expect(saved.blocker.match(script('track.test')).match).toBe(true)
  expect(saved.blocker.match(script('ok.test')).match).toBe(false)
  expect(saved.trackers.match(script('ads.test')).match).toBe(false)
  expect(saved.trackers.match(script('track.test')).match).toBe(true)
  expect(Math.abs(Date.now() - saved.updatedAt)).toBeLessThan(60_000)
})

it('rejects instead of saving an error page as filters', async () => {
  serveLists(503)
  await expect(downloadFilters(dir)).rejects.toThrow('503')
  expect(await readFilters(dir)).toBeNull()
}, 10_000)

it('ignores damaged files', async () => {
  writeFileSync(join(dir, 'engine.bin'), 'nonsense')
  writeFileSync(join(dir, 'trackers.bin'), 'nonsense')
  expect(await readFilters(dir)).toBeNull()
})
