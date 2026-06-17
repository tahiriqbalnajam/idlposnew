import type Database from 'better-sqlite3'
import type { Migration } from './runner'

/**
 * Add customer balance tracking and sales pending amount for udhar/debit sales.
 */
export const migration003CustomerBalance: Migration = {
  version: 3,
  name: 'customer_balance',
  up: (db: Database.Database) => {
    db.exec(`
      -- Customer running balance for udhar (debit) / advance (credit)
      ALTER TABLE customers ADD COLUMN balance REAL DEFAULT 0;

      -- Pending amount on a sale when customer pays via udhar or partial
      ALTER TABLE sales ADD COLUMN pending_amount REAL DEFAULT 0;

      -- Customer ledger / account transactions
      CREATE TABLE IF NOT EXISTS customer_transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('debit', 'credit', 'payment')),
        amount REAL NOT NULL,
        balance_after REAL NOT NULL,
        reference_id INTEGER,
        reference_type TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_customer_transactions_customer ON customer_transactions(customer_id);
      CREATE INDEX IF NOT EXISTS idx_customer_transactions_date ON customer_transactions(created_at);
    `)
  },
}
