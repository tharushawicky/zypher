/** State the main process publishes to the UI. Must stay JSON-serialisable. */

export interface TabError {
  code: number
  description: string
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
  blockedCount: number
  error: TabError | null
}

export type BlockerStatus = 'loading' | 'ready' | 'unavailable'

export interface PrivacyState {
  enabled: boolean
  /** `unavailable` means filter lists could not be loaded, so nothing is being blocked. */
  status: BlockerStatus
}

export interface BrowserState {
  tabs: TabState[]
  activeTabId: number | null
  privacy: PrivacyState
}
