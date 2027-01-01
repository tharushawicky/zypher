import { session, type Session } from 'electron'

/** Everything else (camera, microphone, location, notifications, external apps...) is denied. */
const ALLOWED_PERMISSIONS = new Set(['fullscreen', 'clipboard-sanitized-write'])

/** Session for ordinary browsing, kept apart from the one that runs Zypher's own UI. */
export function createWebSession(): Session {
  const web = session.fromPartition('persist:web')
  web.setPermissionRequestHandler((_contents, permission, callback) =>
    callback(ALLOWED_PERMISSIONS.has(permission))
  )
  web.setPermissionCheckHandler((_contents, permission) => ALLOWED_PERMISSIONS.has(permission))
  return web
}
