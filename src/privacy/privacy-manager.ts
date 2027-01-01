import { EventEmitter } from 'node:events'
import type { ElectronBlocker, Request } from '@ghostery/adblocker-electron'
import type { Session } from 'electron'
import type { BlockerStatus, PrivacyState } from '@shared/types'
import type { SettingsStore } from '../database/settings'
import { loadFilterEngine } from './adblock/filter-engine'

interface PrivacyEvents {
  /** A request from the page with this webContents id was blocked. */
  blocked: [webContentsId: number]
  changed: []
}

/** The only entry point the rest of the app uses for blocking. */
export class PrivacyManager extends EventEmitter<PrivacyEvents> {
  private engine: ElectronBlocker | null = null
  private status: BlockerStatus = 'loading'

  constructor(
    private readonly session: Session,
    private readonly settings: SettingsStore,
    private readonly cachePath: string
  ) {
    super()
  }

  get state(): PrivacyState {
    return { enabled: this.settings.get('adblockEnabled'), status: this.status }
  }

  async start(): Promise<void> {
    try {
      this.engine = await loadFilterEngine(this.cachePath)
      const report = (request: Request): void => {
        if (request.tabId > 0) this.emit('blocked', request.tabId)
      }
      this.engine.on('request-blocked', report)
      this.engine.on('request-redirected', report)
      this.status = 'ready'
      this.apply()
    } catch (error) {
      console.error('[privacy] blocker unavailable', error)
      this.status = 'unavailable'
    }
    this.emit('changed')
  }

  setEnabled(enabled: boolean): void {
    this.settings.set('adblockEnabled', enabled)
    this.apply()
    this.emit('changed')
  }

  private apply(): void {
    if (!this.engine) return
    const { enabled } = this.state
    if (enabled === this.engine.isBlockingEnabled(this.session)) return
    if (enabled) this.engine.enableBlockingInSession(this.session)
    else this.engine.disableBlockingInSession(this.session)
  }
}
