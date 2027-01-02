import { join } from 'node:path'
import { BrowserWindow, nativeTheme, type Session } from 'electron'
import type { UiEvents } from '@shared/ipc'
import type { BrowserState } from '@shared/types'
import type { BlockedRequest, PrivacyManager } from '../../privacy/privacy-manager'
import { TabManager } from '../tabs/tab-manager'

const TITLE_BAR_HEIGHT = 40

const chrome = (): { color: string; symbolColor: string } =>
  nativeTheme.shouldUseDarkColors
    ? { color: '#14191f', symbolColor: '#dfe6ec' }
    : { color: '#dde4ea', symbolColor: '#1b242c' }

/** One browser window: the React UI plus its tabs. */
export class ZypherWindow {
  private static readonly all = new Map<number, ZypherWindow>()

  readonly window: BrowserWindow
  readonly tabs: TabManager
  private publishQueued = false

  /** Finds the window whose UI has this webContents id. Web pages never match. */
  static fromUi(webContentsId: number): ZypherWindow | undefined {
    return this.all.get(webContentsId)
  }

  static fromWindow(window: Electron.BaseWindow | null | undefined): ZypherWindow | undefined {
    return [...this.all.values()].find((candidate) => candidate.window === window)
  }

  static latest(): ZypherWindow | undefined {
    return [...this.all.values()].at(-1)
  }

  constructor(
    webSession: Session,
    private readonly privacy: PrivacyManager
  ) {
    this.window = new BrowserWindow({
      width: 1280,
      height: 820,
      minWidth: 560,
      minHeight: 400,
      show: false,
      backgroundColor: chrome().color,
      titleBarStyle: 'hidden',
      titleBarOverlay: { ...chrome(), height: TITLE_BAR_HEIGHT },
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    this.tabs = new TabManager(this.window, webSession, this.publish)

    const ui = this.window.webContents
    const uiId = ui.id
    ZypherWindow.all.set(uiId, this)
    // The UI itself must never navigate away or open windows.
    ui.on('will-navigate', (event) => event.preventDefault())
    ui.setWindowOpenHandler(() => ({ action: 'deny' }))

    const onBlocked = (request: BlockedRequest): void => this.tabs.recordBlocked(request)
    const onTheme = (): void => {
      this.window.setTitleBarOverlay({ ...chrome(), height: TITLE_BAR_HEIGHT })
      this.window.setBackgroundColor(chrome().color)
    }
    privacy.on('blocked', onBlocked)
    privacy.on('changed', this.publish)
    nativeTheme.on('updated', onTheme)
    this.window.once('ready-to-show', () => this.window.show())
    this.window.once('closed', () => {
      ZypherWindow.all.delete(uiId)
      privacy.off('blocked', onBlocked)
      privacy.off('changed', this.publish)
      nativeTheme.off('updated', onTheme)
      this.tabs.dispose()
    })

    this.tabs.create()
    const devUrl = process.env.ELECTRON_RENDERER_URL
    if (devUrl) void this.window.loadURL(devUrl)
    else void this.window.loadFile(join(__dirname, '../renderer/index.html'))
  }

  state(): BrowserState {
    return {
      tabs: this.tabs.snapshot(),
      activeTabId: this.tabs.activeTabId,
      privacy: this.privacy.state
    }
  }

  newTab(): void {
    this.tabs.create()
    this.focusAddress()
  }

  focusAddress(): void {
    this.window.webContents.focus()
    this.send('ui:focusAddress', null)
  }

  /** Batches bursts of changes (a page can block hundreds of requests) into one message. */
  private readonly publish = (): void => {
    if (this.publishQueued) return
    this.publishQueued = true
    setTimeout(() => {
      this.publishQueued = false
      if (!this.window.isDestroyed()) this.send('state:changed', this.state())
    }, 16)
  }

  private send<E extends keyof UiEvents>(event: E, payload: UiEvents[E]): void {
    this.window.webContents.send(event, payload)
  }
}
