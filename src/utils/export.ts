import Papa from 'papaparse'

export function downloadCsv(data: Record<string, unknown>[], filename: string): void {
  const csv = Papa.unparse(data, {
    quotes: true,
    newline: '\n',
  })

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
