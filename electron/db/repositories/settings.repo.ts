import { dbGet, dbQuery, dbRun } from '../connection'
import type { Setting } from '../types'

export function getAllSettings(): Setting[] {
  return dbQuery<Setting>('SELECT * FROM settings')
}

export function getSetting(key: string): string | null {
  const row = dbGet<Setting>('SELECT value FROM settings WHERE key = ?', [key])
  return row?.value ?? null
}

export function getSettingNumber(key: string, defaultValue = 0): number {
  const value = getSetting(key)
  const parsed = value !== null ? Number(value) : NaN
  return Number.isNaN(parsed) ? defaultValue : parsed
}

export function setSetting(key: string, value: string): void {
  dbRun(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP',
    [key, value]
  )
}

export function setSettings(values: Record<string, string>): void {
  for (const [key, value] of Object.entries(values)) {
    setSetting(key, value)
  }
}

export function deleteSetting(key: string): void {
  dbRun('DELETE FROM settings WHERE key = ?', [key])
}
