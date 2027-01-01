import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { openDatabase } from '../../src/database'
import { SettingsStore } from '../../src/database/settings'

let dir: string
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), 'zypher-db-'))))
afterEach(() => rmSync(dir, { recursive: true, force: true }))

it('uses defaults, then keeps saved settings after reopening', () => {
  const path = join(dir, 'test.db')
  const first = openDatabase(path)
  const settings = new SettingsStore(first)
  expect(settings.get('adblockEnabled')).toBe(true)
  settings.set('adblockEnabled', false)
  first.close()

  const second = openDatabase(path)
  expect(new SettingsStore(second).get('adblockEnabled')).toBe(false)
  second.close()
})
