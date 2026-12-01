import { describe, expect, it } from 'vitest'
import {
  combinarFechaHora,
  combinarHorario,
  esFechaValida,
} from '../../src/utils/ofertaDate'

describe('oferta date utilities', () => {
  it('combina horarios solo cuando ambos extremos existen', () => {
    expect(combinarHorario('17:00', '19:30')).toBe('17:00 - 19:30 hs')
    expect(combinarHorario('', '19:30')).toBe('')
  })

  it('valida fechas reales y años de cuatro dígitos', () => {
    expect(esFechaValida('29', '02', '2028')).toBe(true)
    expect(esFechaValida('29', '02', '2027')).toBe(false)
    expect(esFechaValida('31', '04', '2026')).toBe(false)
    expect(esFechaValida('1', '1', '26')).toBe(false)
  })

  it('forma una fecha ISO local y rechaza entradas incompletas', () => {
    expect(combinarFechaHora('5', '3', '2026', '08:30'))
      .toBe('2026-03-05T08:30')
    expect(combinarFechaHora('31', '04', '2026', '08:30')).toBe('')
    expect(combinarFechaHora('', '3', '2026', '08:30')).toBe('')
  })
})
