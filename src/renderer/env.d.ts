import type { ZypherApi } from '../preload'

declare global {
  interface Window {
    zypher: ZypherApi
  }
}
