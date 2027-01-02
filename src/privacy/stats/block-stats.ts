import type { PrivacyStore } from '../../database/privacy'
import type { BlockCounts, BlockedKind } from '@shared/types'

const FLUSH_DELAY_MS = 5_000

const localDay = (date: Date): string =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')

/** Running totals. Kept in memory and saved in batches, since one page can block hundreds of requests. */
export class BlockStats {
  private day: string
  private savedToday: BlockCounts
  private savedAllTime: BlockCounts
  private unsaved: BlockCounts = { ads: 0, trackers: 0 }
  private timer: NodeJS.Timeout | null = null

  constructor(
    private readonly store: PrivacyStore,
    private readonly now: () => Date = () => new Date()
  ) {
    this.day = localDay(now())
    this.savedToday = store.countsOn(this.day)
    this.savedAllTime = store.allTimeCounts()
  }

  get today(): BlockCounts {
    this.startNewDay()
    return sum(this.savedToday, this.unsaved)
  }

  get allTime(): BlockCounts {
    return sum(this.savedAllTime, this.unsaved)
  }

  record(kind: BlockedKind): void {
    this.startNewDay()
    this.unsaved[kind === 'ad' ? 'ads' : 'trackers']++
    this.timer ??= setTimeout(() => this.flush(), FLUSH_DELAY_MS)
  }

  flush(): void {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    if (this.unsaved.ads + this.unsaved.trackers === 0) return
    this.store.addCounts(this.day, this.unsaved)
    this.savedToday = sum(this.savedToday, this.unsaved)
    this.savedAllTime = sum(this.savedAllTime, this.unsaved)
    this.unsaved = { ads: 0, trackers: 0 }
  }

  private startNewDay(): void {
    const day = localDay(this.now())
    if (day === this.day) return
    this.flush()
    this.day = day
    this.savedToday = this.store.countsOn(day)
  }
}

function sum(a: BlockCounts, b: BlockCounts): BlockCounts {
  return { ads: a.ads + b.ads, trackers: a.trackers + b.trackers }
}
