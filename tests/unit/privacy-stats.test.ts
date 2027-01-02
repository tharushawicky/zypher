import { afterEach, beforeEach, expect, it } from 'vitest'
import { openDatabase } from '../../src/database'
import { PrivacyStore } from '../../src/database/privacy'
import { BlockStats } from '../../src/privacy/stats/block-stats'

let db: ReturnType<typeof openDatabase>
let store: PrivacyStore
beforeEach(() => {
  db = openDatabase(':memory:')
  store = new PrivacyStore(db)
})
afterEach(() => db.close())

it('counts ads and trackers separately and keeps them after a restart', () => {
  const now = () => new Date(2027, 0, 2, 12)
  const stats = new BlockStats(store, now)
  stats.record('ad')
  stats.record('ad')
  stats.record('tracker')
  expect(stats.today).toEqual({ ads: 2, trackers: 1 })
  stats.flush()
  expect(stats.today).toEqual({ ads: 2, trackers: 1 })
  expect(stats.allTime).toEqual({ ads: 2, trackers: 1 })
  expect(new BlockStats(store, now).today).toEqual({ ads: 2, trackers: 1 })
})

it('starts today from zero after midnight but keeps the all-time total', () => {
  let now = new Date(2027, 0, 2, 23, 59)
  const stats = new BlockStats(store, () => now)
  stats.record('ad')
  now = new Date(2027, 0, 3, 0, 1)
  expect(stats.today).toEqual({ ads: 0, trackers: 0 })
  stats.record('tracker')
  stats.flush()
  expect(stats.allTime).toEqual({ ads: 1, trackers: 1 })
  expect(store.countsOn('2027-01-02')).toEqual({ ads: 1, trackers: 0 })
  expect(store.countsOn('2027-01-03')).toEqual({ ads: 0, trackers: 1 })
})

it('remembers allowed sites', () => {
  store.setAllowed('b.com', true)
  store.setAllowed('a.com', true)
  store.setAllowed('a.com', true)
  expect(store.allowedSites()).toEqual(['a.com', 'b.com'])
  store.setAllowed('a.com', false)
  expect(store.allowedSites()).toEqual(['b.com'])
})
