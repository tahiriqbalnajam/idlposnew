import type Database from 'better-sqlite3'
import { logger } from '../../utils/logger'
import { migration001Initial } from './001_initial'
import { migration002SeedData } from './002_seed_data'
import { migration003CustomerBalance } from './003_customer_balance'
import { migration004UserRights } from './004_user_rights'
import { migration005MoreSeedProducts } from './005_more_seed_products'
import { migration006ProductDiscount } from './006_product_discount'
import { migration007ThemeSetting } from './007_theme_setting'

export interface Migration {
  version: number
  name: string
  up: (db: Database.Database) => void
}

const migrations: Migration[] = [
  migration001Initial,
  migration002SeedData,
  migration003CustomerBalance,
  migration004UserRights,
  migration005MoreSeedProducts,
  migration006ProductDiscount,
  migration007ThemeSetting,
]

/**
 * Run pending migrations in order and track the current version in a
 * `_migrations` table. Migrations are executed inside a transaction.
 */
export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  const getVersion = db.prepare('SELECT MAX(version) as version FROM _migrations')
  const currentRow = getVersion.get() as { version: number | null } | undefined
  const currentVersion = currentRow?.version ?? 0

  logger.info(`Current migration version: ${currentVersion}`)

  for (const migration of migrations) {
    if (migration.version > currentVersion) {
      logger.info(`Running migration ${migration.version}: ${migration.name}`)

      const applyMigration = db.transaction(() => {
        migration.up(db)
        db.prepare('INSERT INTO _migrations (version, name) VALUES (?, ?)').run(
          migration.version,
          migration.name
        )
      })

      try {
        applyMigration()
        logger.info(`Migration ${migration.version} applied successfully`)
      } catch (err) {
        logger.error(`Migration ${migration.version} failed`, err)
        throw err
      }
    }
  }
}
