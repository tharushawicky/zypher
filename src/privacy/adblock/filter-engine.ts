import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { ElectronBlocker } from '@ghostery/adblocker-electron'

const MAX_AGE_MS = 24 * 60 * 60 * 1000

/**
 * Loads EasyList, EasyPrivacy and related lists. A cached engine is used straight away,
 * even offline; once it is a day old a new copy is fetched for the next launch.
 */
export async function loadFilterEngine(cachePath: string): Promise<ElectronBlocker> {
  const cached = await readCache(cachePath)
  if (!cached) return download(cachePath)
  if (cached.ageMs > MAX_AGE_MS) {
    download(cachePath).catch((error) => console.warn('[privacy] filter update failed', error))
  }
  return cached.engine
}

async function readCache(path: string): Promise<{ engine: ElectronBlocker; ageMs: number } | null> {
  try {
    const [bytes, info] = await Promise.all([readFile(path), stat(path)])
    return { engine: ElectronBlocker.deserialize(bytes), ageMs: Date.now() - info.mtimeMs }
  } catch {
    // Missing, corrupt, or written by another library version.
    return null
  }
}

async function download(path: string): Promise<ElectronBlocker> {
  const engine = await ElectronBlocker.fromPrebuiltAdsAndTracking(fetch)
  try {
    await mkdir(dirname(path), { recursive: true })
    await writeFile(`${path}.tmp`, engine.serialize())
    await rename(`${path}.tmp`, path)
  } catch (error) {
    console.warn('[privacy] could not cache filters', error)
  }
  return engine
}
