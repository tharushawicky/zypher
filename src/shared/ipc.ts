import { z } from 'zod'
import type { BlockedHost, BrowserState } from './types'

/**
 * The one contract between the UI and the main process.
 *
 * To add a command: add its schema here, its handler in src/main/ipc/router.ts,
 * and its method in src/preload/index.ts. Payloads are validated before a handler runs.
 */
const tab = z.strictObject({ tabId: z.number().int().positive() })
const nothing = z.undefined()
const pixels = z.number().finite().min(0).max(100_000)

export const commandSchemas = {
  'state:get': nothing,
  'tabs:create': nothing,
  'tabs:close': tab,
  'tabs:activate': tab,
  'nav:go': tab.extend({ input: z.string().max(8192) }),
  'nav:back': tab,
  'nav:forward': tab,
  'nav:reload': tab,
  'nav:stop': tab,
  'nav:home': tab,
  'privacy:setEnabled': z.strictObject({ enabled: z.boolean() }),
  /** Takes effect on a site's next page load. */
  'privacy:setSiteBlocking': z.strictObject({
    site: z.string().min(1).max(253),
    enabled: z.boolean()
  }),
  'privacy:updateFilters': nothing,
  /** What was blocked on the tab's current page, most blocked first. */
  'privacy:getBlockedHosts': tab,
  /** Where the UI wants web content drawn, in window pixels. */
  'layout:setContentBounds': z.strictObject({
    x: pixels,
    y: pixels,
    width: pixels,
    height: pixels
  })
}

export type Command = keyof typeof commandSchemas
export type Payload<C extends Command> = z.infer<(typeof commandSchemas)[C]>

export interface CommandResults {
  'state:get': BrowserState
  'privacy:getBlockedHosts': BlockedHost[]
}
export type Result<C extends Command> = C extends keyof CommandResults ? CommandResults[C] : void

/** Messages pushed from the main process to the UI. */
export interface UiEvents {
  'state:changed': BrowserState
  'ui:focusAddress': null
}
