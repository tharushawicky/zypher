import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  adsAndTrackingLists,
  adsLists,
  ElectronBlocker,
  fetchLists,
  fetchResources,
  FiltersEngine
} from '@ghostery/adblocker-electron'

const REQUEST_TIMEOUT_MS = 60_000

/** EasyPrivacy and uBlock Origin's privacy list. */
const trackerLists = adsAndTrackingLists.filter((url) => !adsLists.includes(url))

export interface Filters {
  /** Every list. Decides what is blocked. */
  blocker: ElectronBlocker
  /** Tracker lists only. Used to label a blocked request as a tracker rather than an ad. */
  trackers: FiltersEngine
  updatedAt: number
}

/** Returns the saved filters, or null if they are missing, damaged or from another library version. */
export async function readFilters(directory: string): Promise<Filters | null> {
  try {
    const [blocker, trackers, info] = await Promise.all([
      readFile(join(directory, 'engine.bin')),
      readFile(join(directory, 'trackers.bin')),
      stat(join(directory, 'engine.bin'))
    ])
    return {
      blocker: ElectronBlocker.deserialize(blocker),
      trackers: FiltersEngine.deserialize(trackers),
      updatedAt: info.mtimeMs
    }
  } catch {
    return null
  }
}

/** Downloads current lists and saves them for the next launch. Rejects if any list fails. */
export async function downloadFilters(directory: string): Promise<Filters> {
  const [ads, trackers, resources] = await Promise.all([
    fetchLists(fetchOk, adsLists),
    fetchLists(fetchOk, trackerLists),
    fetchResources(fetchOk)
  ])
  const blocker = ElectronBlocker.parse([...ads, ...trackers].join('\n'))
  blocker.updateResources(resources, String(resources.length))
  const filters: Filters = {
    blocker,
    trackers: FiltersEngine.parse(trackers.join('\n'), { loadCosmeticFilters: false }),
    updatedAt: Date.now()
  }
  try {
    await mkdir(directory, { recursive: true })
    await save(join(directory, 'trackers.bin'), filters.trackers.serialize())
    await save(join(directory, 'engine.bin'), filters.blocker.serialize())
  } catch (error) {
    // Still usable for this session.
    console.warn('[privacy] could not save filters', error)
  }
  return filters
}

/** The library would otherwise parse an HTTP error page as if it were a filter list. */
async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  return response
}

/** Writes beside the target first, so a crash cannot leave a half-written file. */
async function save(path: string, bytes: Uint8Array): Promise<void> {
  await writeFile(`${path}.tmp`, bytes)
  await rename(`${path}.tmp`, path)
}
