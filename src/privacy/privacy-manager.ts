import { EventEmitter } from 'node:events'
import type { ElectronBlocker, Request } from '@ghostery/adblocker-electron'
import type { OnBeforeRequestListenerDetails, OnHeadersReceivedListenerDetails, Session } from 'electron'
import { siteOf } from '@shared/site'
import type { BlockedKind, BlockerStatus, PrivacyState } from '@shared/types'
import type { PrivacyStore } from '../database/privacy'
import type { SettingsStore } from '../database/settings'
import { downloadFilters, readFilters, type Filters } from './adblock/filter-lists'
import { BlockStats } from './stats/block-stats'

const UPDATE_INTERVAL_MS = 24 * 60 * 60 * 1000
const FIRST_RETRY_MS = 60 * 1000
const MAX_RETRY_MS = 60 * 60 * 1000

export interface BlockedRequest {
  webContentsId: number
  kind: BlockedKind
  host: string
}

interface PrivacyEvents {
  /** A request made by a page was blocked. */
  blocked: [request: BlockedRequest]
  changed: []
}

/** The only entry point the rest of the app uses for blocking. */
export class PrivacyManager extends EventEmitter<PrivacyEvents> {
  private filters: Filters | null = null
  private status: BlockerStatus = 'loading'
  private isUpdating = false
  private lastUpdateFailed = false
  private retryDelay = FIRST_RETRY_MS
  private updateTimer: NodeJS.Timeout | undefined
  private allowedSites: Set<string>
  private readonly stats: BlockStats

  constructor(
    private readonly session: Session,
    private readonly settings: SettingsStore,
    private readonly store: PrivacyStore,
    private readonly filtersDirectory: string
  ) {
    super()
    this.allowedSites = new Set(store.allowedSites())
    this.stats = new BlockStats(store)
  }

  get state(): PrivacyState {
    return {
      enabled: this.settings.get('adblockEnabled'),
      status: this.status,
      allowedSites: [...this.allowedSites].sort(),
      today: this.stats.today,
      allTime: this.stats.allTime,
      filters: {
        updatedAt: this.filters?.updatedAt ?? null,
        isUpdating: this.isUpdating,
        lastUpdateFailed: this.lastUpdateFailed
      }
    }
  }

  /** Uses saved filters straight away, even offline, then keeps them up to date. */
  async start(): Promise<void> {
    const saved = await readFilters(this.filtersDirectory)
    if (!saved) return this.updateFilters()
    this.use(saved)
    this.scheduleUpdate(saved.updatedAt + UPDATE_INTERVAL_MS - Date.now())
    this.emit('changed')
  }

  stop(): void {
    clearTimeout(this.updateTimer)
    this.stats.flush()
  }

  async updateFilters(): Promise<void> {
    if (this.isUpdating) return
    clearTimeout(this.updateTimer)
    this.isUpdating = true
    this.emit('changed')
    try {
      this.use(await downloadFilters(this.filtersDirectory))
      this.lastUpdateFailed = false
      this.retryDelay = FIRST_RETRY_MS
      this.scheduleUpdate(UPDATE_INTERVAL_MS)
    } catch (error) {
      console.warn('[privacy] filter update failed', error)
      this.lastUpdateFailed = true
      if (!this.filters) this.status = 'unavailable'
      this.scheduleUpdate(this.retryDelay)
      this.retryDelay = Math.min(this.retryDelay * 2, MAX_RETRY_MS)
    }
    this.isUpdating = false
    this.emit('changed')
  }

  setEnabled(enabled: boolean): void {
    this.settings.set('adblockEnabled', enabled)
    this.apply()
    this.emit('changed')
  }

  setSiteBlocking(site: string, enabled: boolean): void {
    this.store.setAllowed(site, !enabled)
    if (enabled) this.allowedSites.delete(site)
    else this.allowedSites.add(site)
    this.emit('changed')
  }

  private scheduleUpdate(delayMs: number): void {
    this.updateTimer = setTimeout(() => void this.updateFilters(), Math.max(0, delayMs))
  }

  /** Replaces the running filters without a restart. */
  private use(filters: Filters): void {
    const previous = this.filters?.blocker
    if (previous?.isBlockingEnabled(this.session)) previous.disableBlockingInSession(this.session)
    this.skipAllowedSites(filters.blocker)
    const report = (request: Request): void => this.report(request)
    filters.blocker.on('request-blocked', report)
    filters.blocker.on('request-redirected', report)
    this.filters = filters
    this.status = 'ready'
    this.apply()
  }

  private apply(): void {
    const blocker = this.filters?.blocker
    const enabled = this.settings.get('adblockEnabled')
    if (!blocker || enabled === blocker.isBlockingEnabled(this.session)) return
    if (enabled) blocker.enableBlockingInSession(this.session)
    else blocker.disableBlockingInSession(this.session)
  }

  private report(request: Request): void {
    const kind = this.filters?.trackers.match(request).match ? 'tracker' : 'ad'
    this.stats.record(kind)
    // Requests from service workers belong to no tab, so they only reach the totals.
    if (request.tabId > 0) {
      this.emit('blocked', { webContentsId: request.tabId, kind, host: request.hostname })
    }
  }

  /**
   * The library has no per-site switch, so its three hooks are wrapped: blocked
   * requests, added security headers and hidden page elements.
   */
  private skipAllowedSites(blocker: ElectronBlocker): void {
    const { onBeforeRequest, onHeadersReceived, onInjectCosmeticFilters } = blocker
    blocker.onBeforeRequest = (details, callback) =>
      this.isAllowed(pageUrl(details)) ? callback({}) : onBeforeRequest(details, callback)
    blocker.onHeadersReceived = (details, callback) =>
      this.isAllowed(pageUrl(details)) ? callback({}) : onHeadersReceived(details, callback)
    blocker.onInjectCosmeticFilters = async (event, url, message) => {
      if (!this.isAllowed(event.senderFrame?.top?.url ?? url)) {
        await onInjectCosmeticFilters(event, url, message)
      }
    }
  }

  private isAllowed(url: string): boolean {
    const site = this.allowedSites.size > 0 ? siteOf(url) : null
    return site !== null && this.allowedSites.has(site)
  }
}

/** The page a request belongs to, which is not the server it is going to. */
function pageUrl(details: OnBeforeRequestListenerDetails | OnHeadersReceivedListenerDetails): string {
  if (details.resourceType === 'mainFrame') return details.url
  return details.frame?.top?.url || details.referrer
}
