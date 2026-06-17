export interface Customer {
  id: number
  name: string
  phone: string | null
  email: string | null
  address: string | null
  cnic: string | null
  loyaltyPoints: number
  totalSpent: number
  visitCount: number
  balance: number
  notes: string | null
  createdAt: string
}

export interface CustomerTransaction {
  id: number
  customerId: number
  type: 'debit' | 'credit' | 'payment'
  amount: number
  balanceAfter: number
  referenceId: number | null
  referenceType: string | null
  notes: string | null
  createdAt: string
}
