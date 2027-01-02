import { DatabaseSync } from 'node:sqlite'

/**
 * Applied in order, once each. Append only: editing a migration that has shipped
 * leaves existing users with a different schema from new ones.
 */
const migrations: readonly string[] = [
  `CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT`,
  `CREATE TABLE blocked_daily (day TEXT PRIMARY KEY, ads INTEGER NOT NULL, trackers INTEGER NOT NULL) STRICT;
   CREATE TABLE allowed_sites (site TEXT PRIMARY KEY) STRICT`
]

export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
  const version = Number(db.prepare('PRAGMA user_version').get()?.user_version ?? 0)
  for (const [index, sql] of migrations.entries()) {
    if (index < version) continue
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.exec(`PRAGMA user_version = ${index + 1}`)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  return db
}
