import type Database from 'better-sqlite3'
import type { Migration } from './runner'

export const migration004UserRights: Migration = {
  version: 4,
  name: 'add_user_permissions',
  up: (db: Database.Database) => {
    db.exec(`
      ALTER TABLE users ADD COLUMN permissions TEXT;
    `)
  },
}
