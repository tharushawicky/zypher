import { join } from 'node:path'
import { app } from 'electron'
import { openDatabase } from '../database'
import { PrivacyStore } from '../database/privacy'
import { SettingsStore } from '../database/settings'
import { PrivacyManager } from '../privacy/privacy-manager'
import { installMenu } from './browser/menu'
import { ZypherWindow } from './browser/zypher-window'
import { registerIpc } from './ipc/router'
import { createWebSession } from './security/web-session'

// Sites serve degraded pages to unknown tokens, so present as the Chromium build this is.
app.userAgentFallback = app.userAgentFallback.replace(/ (Electron|Zypher)\/\S+/gi, '')

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  void app.whenReady().then(start)
}

function start(): void {
  const userData = app.getPath('userData')
  const db = openDatabase(join(userData, 'zypher.db'))
  const webSession = createWebSession()
  const privacy = new PrivacyManager(
    webSession,
    new SettingsStore(db),
    new PrivacyStore(db),
    join(userData, 'filters')
  )
  const openWindow = (): void => void new ZypherWindow(webSession, privacy)

  registerIpc(privacy)
  installMenu(openWindow)
  openWindow()
  void privacy.start()

  app.on('second-instance', () => {
    const existing = ZypherWindow.latest()?.window
    if (!existing) return openWindow()
    if (existing.isMinimized()) existing.restore()
    existing.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.on('will-quit', () => {
    privacy.stop()
    db.close()
  })
}
