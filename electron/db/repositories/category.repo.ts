import { dbGet, dbQuery, dbRun } from '../connection'
import type { Category } from '../types'

export function getAllCategories(): Category[] {
  return dbQuery<Category>('SELECT * FROM categories ORDER BY sort_order, name')
}

export function getCategoryById(id: number): Category | undefined {
  return dbGet<Category>('SELECT * FROM categories WHERE id = ?', [id])
}

export interface CreateCategoryInput {
  name: string
  parent_id?: number | null
  sort_order?: number
}

export function createCategory(input: CreateCategoryInput): number {
  const result = dbRun(
    'INSERT INTO categories (name, parent_id, sort_order) VALUES (?, ?, ?)',
    [input.name, input.parent_id ?? null, input.sort_order ?? 0]
  )
  return result.lastID
}

export interface UpdateCategoryInput {
  id: number
  name?: string
  parent_id?: number | null
  sort_order?: number
  active?: number
}

export function updateCategory(input: UpdateCategoryInput): void {
  const fields: string[] = []
  const values: unknown[] = []

  if (input.name !== undefined) {
    fields.push('name = ?')
    values.push(input.name)
  }
  if (input.parent_id !== undefined) {
    fields.push('parent_id = ?')
    values.push(input.parent_id)
  }
  if (input.sort_order !== undefined) {
    fields.push('sort_order = ?')
    values.push(input.sort_order)
  }
  if (input.active !== undefined) {
    fields.push('active = ?')
    values.push(input.active)
  }

  if (fields.length === 0) {
    return
  }

  values.push(input.id)
  dbRun(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, values)
}

export function deleteCategory(id: number): void {
  dbRun('DELETE FROM categories WHERE id = ?', [id])
}
