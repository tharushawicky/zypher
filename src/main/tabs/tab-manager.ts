import {
  WebContentsView,
  type BrowserWindow,
  type Rectangle,
  type Session,
  type WebContents,
  type WebPreferences
} from 'electron'
import type { BlockedHost, TabError, TabState } from '@shared/types'
import type { BlockedRequest } from '../../privacy/privacy-manager'
import { isWebUrl, resolveAddress } from '../navigation/address'

interface Tab {
  id: number
  /** Created on first navigation, so an unused home tab costs no renderer process. */
  view: WebContentsView | null
  isHome: boolean
  url: string
  title: string
  favicon: string | null
  /** Keyed by kind and host. */
  blocked: Map<string, BlockedHost>
  error: TabError | null
}

const HOME_TITLE = 'New tab'
const ERR_ABORTED = -3
let nextTabId = 1

function countBlocked(tab: Tab, kind: BlockedHost['kind']): number {
  let total = 0
  for (const entry of tab.blocked.values()) if (entry.kind === kind) total += entry.count
  return total
}

/** Owns the tabs of one window. Web pages live in views layered over the UI's content area. */
export class TabManager {
  private tabs: Tab[] = []
  private activeId: number | null = null
  private bounds: Rectangle = { x: 0, y: 0, width: 0, height: 0 }
  private isPageFullscreen = false
  private disposed = false

  constructor(
    private readonly window: BrowserWindow,
    private readonly session: Session,
    private readonly onChange: () => void
  ) {}

  get activeTabId(): number | null {
    return this.activeId
  }

  snapshot(): TabState[] {
    return this.tabs.map((tab) => {
      const contents = tab.view?.webContents
      const history = contents?.navigationHistory
      return {
        id: tab.id,
        title: tab.isHome ? HOME_TITLE : tab.title || tab.url || HOME_TITLE,
        url: tab.isHome ? '' : tab.url,
        favicon: tab.isHome ? null : tab.favicon,
        isHome: tab.isHome,
        isLoading: !tab.isHome && (contents?.isLoading() ?? false),
        // From home, "back" returns to the page that was open.
        canGoBack: tab.isHome ? !!contents : (history?.canGoBack() ?? false),
        canGoForward: !tab.isHome && (history?.canGoForward() ?? false),
        blocked: {
          ads: tab.isHome ? 0 : countBlocked(tab, 'ad'),
          trackers: tab.isHome ? 0 : countBlocked(tab, 'tracker')
        },
        error: tab.isHome ? null : tab.error
      }
    })
  }

  create(): number {
    const tab = this.addTab()
    this.activate(tab.id)
    return tab.id
  }

  activate(id: number): void {
    if (!this.find(id)) return
    this.activeId = id
    this.layout()
    this.focusPage()
    this.onChange()
  }

  activateOffset(offset: number): void {
    const index = this.tabs.findIndex((tab) => tab.id === this.activeId)
    const next = this.tabs[(index + offset + this.tabs.length) % this.tabs.length]
    if (next) this.activate(next.id)
  }

  close(id: number): void {
    const index = this.tabs.findIndex((tab) => tab.id === id)
    const [tab] = index < 0 ? [] : this.tabs.splice(index, 1)
    if (!tab) return
    this.destroyView(tab)
    if (this.tabs.length === 0) {
      this.window.close()
    } else if (this.activeId === id) {
      this.activate((this.tabs[index] ?? this.tabs[index - 1]!).id)
    } else {
      this.onChange()
    }
  }

  go(id: number, input: string): void {
    const tab = this.find(id)
    const url = resolveAddress(input)
    if (!tab || !url) return
    tab.isHome = false
    tab.error = null
    tab.url = url
    tab.title = ''
    tab.favicon = null
    const view = (tab.view ??= this.attachView(tab))
    // Failures are reported through did-fail-load.
    view.webContents.loadURL(url).catch(() => {})
    this.layout()
    this.focusPage()
    this.onChange()
  }

  back(id: number): void {
    const tab = this.find(id)
    if (!tab?.view) return
    if (tab.isHome) this.setHome(tab, false)
    else tab.view.webContents.navigationHistory.goBack()
  }

  forward(id: number): void {
    const tab = this.find(id)
    if (tab && !tab.isHome) tab.view?.webContents.navigationHistory.goForward()
  }

  reload(id: number): void {
    const tab = this.find(id)
    if (!tab?.view || tab.isHome) return
    // A failed load may not have committed, so retry its address instead of the previous page.
    if (tab.error) this.go(id, tab.url)
    else tab.view.webContents.reload()
  }

  stop(id: number): void {
    this.find(id)?.view?.webContents.stop()
  }

  home(id: number): void {
    const tab = this.find(id)
    if (!tab) return
    tab.view?.webContents.stop()
    this.setHome(tab, true)
  }

  /** Web contents of the visible page, or null when the UI is showing home or an error. */
  activePage(): WebContents | null {
    const tab = this.find(this.activeId)
    return tab && this.showsPage(tab) ? tab.view!.webContents : null
  }

  setBounds(bounds: Rectangle): void {
    this.bounds = {
      x: Math.round(bounds.x),
      y: Math.round(bounds.y),
      width: Math.round(bounds.width),
      height: Math.round(bounds.height)
    }
    this.layout()
  }

  blockedHosts(id: number): BlockedHost[] {
    const tab = this.find(id)
    if (!tab || tab.isHome) return []
    return [...tab.blocked.values()].sort((a, b) => b.count - a.count)
  }

  recordBlocked({ webContentsId, kind, host }: BlockedRequest): void {
    const tab = this.tabs.find((candidate) => candidate.view?.webContents?.id === webContentsId)
    if (!tab) return
    const key = `${kind} ${host}`
    const entry = tab.blocked.get(key)
    if (entry) entry.count++
    else tab.blocked.set(key, { host, kind, count: 1 })
    this.onChange()
  }

  /** Electron does not destroy child views with their window, so this must run on close. */
  dispose(): void {
    this.disposed = true
    for (const tab of this.tabs) tab.view?.webContents?.close()
    this.tabs = []
  }

  private find(id: number | null): Tab | undefined {
    return this.tabs.find((tab) => tab.id === id)
  }

  private addTab(): Tab {
    const tab: Tab = {
      id: nextTabId++,
      view: null,
      isHome: true,
      url: '',
      title: '',
      favicon: null,
      blocked: new Map(),
      error: null
    }
    this.tabs.push(tab)
    return tab
  }

  private setHome(tab: Tab, isHome: boolean): void {
    tab.isHome = isHome
    tab.view?.webContents.setAudioMuted(isHome)
    this.layout()
    this.onChange()
  }

  private showsPage(tab: Tab): boolean {
    return !!tab.view && !tab.isHome && !tab.error
  }

  private layout(): void {
    if (this.disposed) return
    const [width = 0, height = 0] = this.window.getContentSize()
    for (const tab of this.tabs) {
      if (!tab.view) continue
      const visible = tab.id === this.activeId && this.showsPage(tab)
      tab.view.setVisible(visible)
      if (visible) {
        tab.view.setBounds(this.isPageFullscreen ? { x: 0, y: 0, width, height } : this.bounds)
      }
    }
  }

  private focusPage(): void {
    this.activePage()?.focus()
  }

  private destroyView(tab: Tab): void {
    if (!tab.view) return
    this.window.contentView.removeChildView(tab.view)
    tab.view.webContents?.close()
    tab.view = null
  }

  private webPreferences(): WebPreferences {
    return {
      session: this.session,
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: false
    }
  }

  /** `adopted` is a page opened by window.open, which must keep its link to the opener. */
  private attachView(tab: Tab, adopted?: WebContents): WebContentsView {
    const view = adopted
      ? new WebContentsView({ webContents: adopted })
      : new WebContentsView({ webPreferences: this.webPreferences() })
    view.setBackgroundColor('#ffffff')
    view.setVisible(false)
    this.window.contentView.addChildView(view)
    this.listen(tab, view.webContents)
    return view
  }

  private listen(tab: Tab, contents: WebContents): void {
    const update = (): void => {
      if (!this.disposed) this.onChange()
    }
    const blockUnsafe = (event: { url: string; preventDefault(): void }): void => {
      if (!isWebUrl(event.url)) event.preventDefault()
    }
    contents.on('will-navigate', blockUnsafe)
    contents.on('will-redirect', blockUnsafe)

    contents.on('did-start-loading', update)
    contents.on('did-stop-loading', () => {
      // Drops the typed address if the navigation was cancelled or became a download.
      if (!tab.error) tab.url = contents.getURL() || tab.url
      update()
    })
    contents.on('did-start-navigation', (event) => {
      if (!event.isMainFrame || event.isSameDocument) return
      tab.blocked.clear()
      tab.error = null
      this.layout()
      update()
    })
    contents.on('did-navigate', (_event, url) => {
      tab.url = url
      tab.title = ''
      tab.favicon = null
      update()
    })
    contents.on('did-navigate-in-page', (_event, url, isMainFrame) => {
      if (!isMainFrame) return
      tab.url = url
      update()
    })
    contents.on('page-title-updated', (_event, title) => {
      tab.title = title
      update()
    })
    contents.on('page-favicon-updated', (_event, favicons) => {
      tab.favicon = favicons.find((icon) => isWebUrl(icon) || icon.startsWith('data:image/')) ?? null
      update()
    })
    contents.on('did-fail-load', (_event, code, description, url, isMainFrame) => {
      if (isMainFrame && code !== ERR_ABORTED) this.fail(tab, { code, description }, url)
    })
    contents.on('render-process-gone', (_event, { reason }) => {
      if (reason !== 'clean-exit') this.fail(tab, { code: 0, description: `Page crashed (${reason})` })
    })
    contents.on('enter-html-full-screen', () => this.setPageFullscreen(true))
    contents.on('leave-html-full-screen', () => this.setPageFullscreen(false))

    contents.setWindowOpenHandler(({ url, disposition }) => {
      if (url && url !== 'about:blank' && !isWebUrl(url)) return { action: 'deny' }
      return {
        action: 'allow',
        overrideBrowserWindowOptions: { webPreferences: this.webPreferences() },
        createWindow: (options) => {
          // Electron passes the already-created page here but leaves it out of the type.
          const { webContents } = options as { webContents?: WebContents }
          const opened = this.addTab()
          opened.isHome = false
          opened.url = url
          opened.view = this.attachView(opened, webContents)
          if (!webContents) opened.view.webContents.loadURL(url).catch(() => {})
          if (disposition === 'background-tab') this.onChange()
          else this.activate(opened.id)
          return opened.view.webContents
        }
      }
    })
    // Covers pages that call window.close() on themselves.
    contents.once('destroyed', () => {
      if (!this.disposed && tab.view) this.close(tab.id)
    })
  }

  private fail(tab: Tab, error: TabError, url?: string): void {
    if (this.disposed) return
    tab.error = error
    if (url) tab.url = url
    this.layout()
    this.onChange()
  }

  private setPageFullscreen(value: boolean): void {
    this.isPageFullscreen = value
    this.layout()
  }
}
