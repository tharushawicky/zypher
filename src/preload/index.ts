import { contextBridge, ipcRenderer } from 'electron'
import type { Command, Payload, Result, UiEvents } from '@shared/ipc'

// Type-only imports: a sandboxed preload cannot load npm packages at run time.
const invoke = <C extends Command>(
  command: C,
  ...payload: Payload<C> extends undefined ? [] : [Payload<C>]
): Promise<Result<C>> => ipcRenderer.invoke(command, ...payload)

function on<E extends keyof UiEvents>(event: E, listener: (payload: UiEvents[E]) => void): () => void {
  const wrapped = (_event: unknown, payload: UiEvents[E]): void => listener(payload)
  ipcRenderer.on(event, wrapped)
  return () => ipcRenderer.off(event, wrapped)
}

const api = {
  getState: () => invoke('state:get'),
  onState: (listener: (state: UiEvents['state:changed']) => void) => on('state:changed', listener),
  onFocusAddress: (listener: () => void) => on('ui:focusAddress', listener),
  createTab: () => invoke('tabs:create'),
  closeTab: (tabId: number) => invoke('tabs:close', { tabId }),
  activateTab: (tabId: number) => invoke('tabs:activate', { tabId }),
  go: (tabId: number, input: string) => invoke('nav:go', { tabId, input }),
  back: (tabId: number) => invoke('nav:back', { tabId }),
  forward: (tabId: number) => invoke('nav:forward', { tabId }),
  reload: (tabId: number) => invoke('nav:reload', { tabId }),
  stop: (tabId: number) => invoke('nav:stop', { tabId }),
  home: (tabId: number) => invoke('nav:home', { tabId }),
  setBlocking: (enabled: boolean) => invoke('privacy:setEnabled', { enabled }),
  setSiteBlocking: (site: string, enabled: boolean) =>
    invoke('privacy:setSiteBlocking', { site, enabled }),
  updateFilters: () => invoke('privacy:updateFilters'),
  getBlockedHosts: (tabId: number) => invoke('privacy:getBlockedHosts', { tabId }),
  setContentBounds: (bounds: Payload<'layout:setContentBounds'>) =>
    invoke('layout:setContentBounds', bounds)
}

export type ZypherApi = typeof api

contextBridge.exposeInMainWorld('zypher', api)
