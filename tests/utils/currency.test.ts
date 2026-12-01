import { describe, expect, it } from 'vitest'
import { formatPEN } from '../../src/utils/currency'

describe('formato de moneda peruana', () => {
  it('muestra la moneda PEN con el formato regional peruano', () => {
    const formatted = formatPEN(1234.5)

    expect(formatted).toContain('S/')
    expect(formatted).toContain('1,234.50')
  })
})
