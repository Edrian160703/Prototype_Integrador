export function isValidDecimal(value: string): boolean {
  return /^\d{1,8}(\.\d{1,2})?$/.test(value.trim())
}

export function normalizeDecimalOnBlur(value: string): string {
  const trimmed = value.trim()
  if (!trimmed || !isValidDecimal(trimmed)) return trimmed
  return Number(trimmed).toFixed(2)
}

/** Solo deja dígitos y un punto decimal (acepta coma), con hasta 3 enteros y 2 decimales. */
export function sanitizeDecimalInput(value: string): string {
  const cleaned = value.replace(/,/g, '.').replace(/[^\d.]/g, '')
  const [integer, ...rest] = cleaned.split('.')
  if (rest.length === 0) return integer.slice(0, 3)
  return `${integer.slice(0, 3) || '0'}.${rest.join('').slice(0, 2)}`
}
