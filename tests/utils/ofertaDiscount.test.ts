import { describe, expect, it } from 'vitest'
import { calculateOfertaDiscount } from '../../src/utils/ofertaDiscount'

describe('calculateOfertaDiscount', () => {
  it('calcula el porcentaje redondeado de una oferta válida', () => {
    expect(calculateOfertaDiscount('20', '15')).toEqual({
      valid: true,
      percentage: 25,
    })
  })

  it('rechaza precios iguales, mayores o formatos inválidos', () => {
    expect(calculateOfertaDiscount('20', '20').valid).toBe(false)
    expect(calculateOfertaDiscount('20', '25').valid).toBe(false)
    expect(calculateOfertaDiscount('abc', '10').valid).toBe(false)
    expect(calculateOfertaDiscount('20', '-1').valid).toBe(false)
  })
})
