export function utcInstant(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value)) return null
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return null
  const canonical = date.toISOString()
  return canonical === (value.includes('.') ? value : value.replace('Z', '.000Z')) ? canonical : null
}

export function httpUrl(value: string): string | null {
  try {
    if (!/^https?:\/\//i.test(value)) return null
    const parsed = new URL(value)
    return parsed.hostname && !parsed.username && !parsed.password ? parsed.href : null
  } catch {
    return null
  }
}

export function calendarDate(value: string): boolean {
  return utcInstant(value + 'T00:00:00Z') !== null
}
