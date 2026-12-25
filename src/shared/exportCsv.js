// Every module's "Export CSV" button: exportCsv('f1_trips.csv', rows)
export function exportCsv(filename, rows) {
  if (!rows.length) return
  const cols = Object.keys(rows[0])
  const cell = (v) => {
    // Excel runs a cell that starts with = + - or @ as a formula, and some text here is typed by users.
    const s = v?.toDate ? v.toDate().toISOString() : typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
