const PEN_FORMATTER = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
})

export function formatPEN(amount: number): string {
  return PEN_FORMATTER.format(amount)
}
