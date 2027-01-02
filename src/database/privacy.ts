import type { DatabaseSync } from 'node:sqlite'
import type { BlockCounts } from '@shared/types'

/** Daily totals and the allowlist. Blocked addresses and visited pages are never stored. */
export class PrivacyStore {
  constructor(private readonly db: DatabaseSync) {}

  /** `day` is YYYY-MM-DD in local time. */
  countsOn(day: string): BlockCounts {
    const row = this.db.prepare('SELECT ads, trackers FROM blocked_daily WHERE day = ?').get(day)
    return { ads: Number(row?.ads ?? 0), trackers: Number(row?.trackers ?? 0) }
  }

  allTimeCounts(): BlockCounts {
    const row = this.db
      .prepare('SELECT total(ads) AS ads, total(trackers) AS trackers FROM blocked_daily')
      .get()
    return { ads: Number(row?.ads), trackers: Number(row?.trackers) }
  }

  addCounts(day: string, { ads, trackers }: BlockCounts): void {
    this.db
      .prepare(
        `INSERT INTO blocked_daily VALUES (?, ?, ?)
         ON CONFLICT (day) DO UPDATE SET ads = ads + excluded.ads, trackers = trackers + excluded.trackers`
      )
      .run(day, ads, trackers)
  }

  allowedSites(): string[] {
    return this.db
      .prepare('SELECT site FROM allowed_sites ORDER BY site')
      .all()
      .map((row) => String(row.site))
  }

  setAllowed(site: string, allowed: boolean): void {
    this.db
      .prepare(allowed ? 'INSERT OR IGNORE INTO allowed_sites VALUES (?)' : 'DELETE FROM allowed_sites WHERE site = ?')
      .run(site)
  }
}
