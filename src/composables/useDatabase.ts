/**
 * Thin renderer-side wrapper around the exposed database IPC API.
 * Provides typed helpers for common query patterns.
 */
export function useDatabase() {
  const api = window.electronAPI.db

  async function query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]> {
    return (await api.query(sql, params)) as T[]
  }

  async function get<T = unknown>(sql: string, params?: unknown[]): Promise<T | undefined> {
    return (await api.get(sql, params)) as T | undefined
  }

  async function run(sql: string, params?: unknown[]): Promise<{ lastID: number; changes: number }> {
    return await api.run(sql, params)
  }

  async function transaction(
    queries: Array<{ sql: string; params: unknown[] }>
  ): Promise<unknown[]> {
    return (await api.transaction(queries)) as unknown[]
  }

  async function close(): Promise<void> {
    await api.close()
  }

  return { query, get, run, transaction, close }
}
