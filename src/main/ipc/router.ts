import { ipcMain } from 'electron'
import { commandSchemas, type Command, type Payload, type Result } from '@shared/ipc'
import type { PrivacyManager } from '../../privacy/privacy-manager'
import { ZypherWindow } from '../browser/zypher-window'

type Handlers = {
  [C in Command]: (target: ZypherWindow, payload: Payload<C>) => Result<C>
}

export function registerIpc(privacy: PrivacyManager): void {
  const handlers: Handlers = {
    'state:get': (w) => w.state(),
    'tabs:create': (w) => w.newTab(),
    'tabs:close': (w, { tabId }) => w.tabs.close(tabId),
    'tabs:activate': (w, { tabId }) => w.tabs.activate(tabId),
    'nav:go': (w, { tabId, input }) => w.tabs.go(tabId, input),
    'nav:back': (w, { tabId }) => w.tabs.back(tabId),
    'nav:forward': (w, { tabId }) => w.tabs.forward(tabId),
    'nav:reload': (w, { tabId }) => w.tabs.reload(tabId),
    'nav:stop': (w, { tabId }) => w.tabs.stop(tabId),
    'nav:home': (w, { tabId }) => w.tabs.home(tabId),
    'privacy:setEnabled': (_w, { enabled }) => privacy.setEnabled(enabled),
    'privacy:setSiteBlocking': (_w, { site, enabled }) => privacy.setSiteBlocking(site, enabled),
    'privacy:updateFilters': () => void privacy.updateFilters(),
    'privacy:getBlockedHosts': (w, { tabId }) => w.tabs.blockedHosts(tabId),
    'layout:setContentBounds': (w, bounds) => w.tabs.setBounds(bounds)
  }
  for (const command of Object.keys(handlers) as Command[]) register(command, handlers[command])
}

function register<C extends Command>(command: C, handler: Handlers[C]): void {
  ipcMain.handle(command, (event, payload: unknown) => {
    // Only the top frame of a Zypher UI may send commands; web pages are refused.
    const target = ZypherWindow.fromUi(event.sender.id)
    if (!target || event.senderFrame !== event.sender.mainFrame) {
      throw new Error(`Refused ${command}: untrusted sender`)
    }
    return handler(target, commandSchemas[command].parse(payload) as Payload<C>)
  })
}
