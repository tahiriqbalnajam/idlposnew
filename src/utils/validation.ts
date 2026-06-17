const PK_PHONE_REGEX = /^((\+92)?(0092)?(92)?(0)?3[0-9]{2}[0-9]{7})$/
const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidPkPhone(value: string): boolean {
  return PK_PHONE_REGEX.test(value)
}

export function normalizePkPhone(value: string): string {
  const digits = value.replace(/\D/g, '')
  if (digits.length === 10 && digits.startsWith('3')) {
    return `0${digits}`
  }
  if (digits.length === 12 && digits.startsWith('92')) {
    return `0${digits.slice(2)}`
  }
  if (digits.length === 13 && digits.startsWith('920')) {
    return digits.slice(2)
  }
  return value
}

export function isValidCnic(value: string): boolean {
  return CNIC_REGEX.test(value)
}

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value)
}

export function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && !Number.isNaN(value) && value >= 0
}
