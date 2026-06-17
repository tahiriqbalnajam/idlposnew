export interface Shift {
  id: number
  user_id: number
  opened_at: string
  closed_at: string | null
  opening_cash: number
  closing_cash: number | null
  expected_cash: number | null
  cash_difference: number | null
  total_sales: number
  total_transactions: number
  status: 'open' | 'closed'
  notes: string | null
}
