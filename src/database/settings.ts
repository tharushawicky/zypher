import type { DatabaseSync } from 'node:sqlite'

export interface Settings {
  adblockEnabled: boolean
}

const defaults: Settings = { adblockEnabled: true }

export class SettingsStore {
  constructor(private readonly db: DatabaseSync) {}

  get<K extends keyof Settings>(key: K): Settings[K] {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key)
    return row ? (JSON.parse(String(row.value)) as Settings[K]) : defaults[key]
  }

  set<K extends keyof Settings>(key: K, value: Settings[K]): void {
    this.db
      .prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value')
      .run(key, JSON.stringify(value))
  }
}
