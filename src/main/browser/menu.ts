import { Menu, type MenuItemConstructorOptions } from 'electron'
import { ZypherWindow } from './zypher-window'

/** The menu bar is hidden; it exists so shortcuts work whether the UI or a page has focus. */
export function installMenu(openWindow: () => void): void {
  const item = (
    label: string,
    accelerator: string,
    run: (target: ZypherWindow, tabId: number) => void
  ): MenuItemConstructorOptions => ({
    label,
    accelerator,
    click: (_item, window) => {
      const target = ZypherWindow.fromWindow(window)
      const tabId = target?.tabs.activeTabId
      if (target && tabId != null) run(target, tabId)
    }
  })
  const zoom = (change: (level: number) => number) => (target: ZypherWindow) => {
    const page = target.tabs.activePage()
    page?.setZoomLevel(Math.min(6, Math.max(-4, change(page.getZoomLevel()))))
  }

  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'File',
        submenu: [
          item('New tab', 'CmdOrCtrl+T', (w) => w.newTab()),
          { label: 'New window', accelerator: 'CmdOrCtrl+N', click: openWindow },
          item('Close tab', 'CmdOrCtrl+W', (w, id) => w.tabs.close(id)),
          { role: 'quit' }
        ]
      },
      { role: 'editMenu' },
      {
        label: 'View',
        submenu: [
          item('Address bar', 'CmdOrCtrl+L', (w) => w.focusAddress()),
          item('Reload', 'CmdOrCtrl+R', (w, id) => w.tabs.reload(id)),
          item('Reload', 'F5', (w, id) => w.tabs.reload(id)),
          item('Zoom in', 'CmdOrCtrl+=', zoom((level) => level + 0.5)),
          item('Zoom out', 'CmdOrCtrl+-', zoom((level) => level - 0.5)),
          item('Actual size', 'CmdOrCtrl+0', zoom(() => 0)),
          item('Developer tools', 'F12', (w) => w.tabs.activePage()?.toggleDevTools()),
          { role: 'togglefullscreen' }
        ]
      },
      {
        label: 'Go',
        submenu: [
          item('Back', 'Alt+Left', (w, id) => w.tabs.back(id)),
          item('Forward', 'Alt+Right', (w, id) => w.tabs.forward(id)),
          item('Home', 'Alt+Home', (w, id) => w.tabs.home(id)),
          item('Next tab', 'Ctrl+Tab', (w) => w.tabs.activateOffset(1)),
          item('Previous tab', 'Ctrl+Shift+Tab', (w) => w.tabs.activateOffset(-1))
        ]
      }
    ])
  )
}
