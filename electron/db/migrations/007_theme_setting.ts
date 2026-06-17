import type Database from 'better-sqlite3'
import type { Migration } from './runner'

/**
 * Add theme preference to settings.
 */
export const migration007ThemeSetting: Migration = {
  version: 7,
  name: 'theme_setting',
  up: (db: Database.Database) => {
    db.exec(`
      INSERT INTO settings (key, value) VALUES ('theme', 'dark')
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP;
    `)
  },
}
