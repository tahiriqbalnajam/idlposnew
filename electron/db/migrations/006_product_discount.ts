import type Database from 'better-sqlite3'
import type { Migration } from './runner'

/**
 * Add a default discount field to products.
 */
export const migration006ProductDiscount: Migration = {
  version: 6,
  name: 'product_discount',
  up: (db: Database.Database) => {
    db.exec(`
      ALTER TABLE products ADD COLUMN discount REAL DEFAULT 0;
    `)
  },
}
