/** State the main process publishes to the UI. Must stay JSON-serialisable. */

export interface TabError {
  code: number
  description: string
}

export type BlockedKind = 'ad' | 'tracker'

export interface BlockCounts {
  ads: number
  trackers: number
}

export interface TabState {
  id: number
  title: string
  /** Empty string while the home page is showing. */
  url: string
  favicon: string | null
  isHome: boolean
  isLoading: boolean
  canGoBack: boolean
  canGoForward: boolean
  /** Requests blocked since this tab's last page load. */
  blocked: BlockCounts
  error: TabError | null
}

/** One server whose requests were blocked on the current page. */
export interface BlockedHost {
  host: string
  kind: BlockedKind
  count: number
}

export type BlockerStatus = 'loading' | 'ready' | 'unavailable'

export interface PrivacyState {
  enabled: boolean
  /** `unavailable` means filter lists could not be loaded, so nothing is being blocked. */
  status: BlockerStatus
  /** Sites where the user has turned blocking off, as returned by `siteOf`. */
  allowedSites: string[]
  today: BlockCounts
  allTime: BlockCounts
  filters: {
    /** Milliseconds since the epoch, or null before the first download. */
    updatedAt: number | null
    isUpdating: boolean
    lastUpdateFailed: boolean
  }
}

export interface BrowserState {
  tabs: TabState[]
  activeTabId: number | null
  privacy: PrivacyState
}
