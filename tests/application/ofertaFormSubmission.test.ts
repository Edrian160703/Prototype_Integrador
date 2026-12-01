import { describe, expect, it } from 'vitest'
import {
  normalizeOfertaFormValues,
  prepareOfertaSubmission,
} from '../../src/utils/ofertaFormSubmission'
import { calculateOfertaDiscount } from '../../src/utils/ofertaDiscount'
import type { OfertaFormValidationContext, OfertaFormValues } from '../../src/utils/ofertaFormTypes'

const values: OfertaFormValues = {
  nombre_producto: '  Pan del día  ',
  id_categoria: 'panaderia',
  descripcion: '  Pan recién horneado  ',
  precio_original: '12',
  precio_oferta: '8.5',
  cantidad_disponible: '4',
  horario_recojo: ' 17:00 - 19:00 hs ',
  fecha_limite: '2027-04-08T18:00',
  fecha_vencimiento: '2027-04-10',
  imagen_url: '',
}

const validationContext: OfertaFormValidationContext = {
  horarioInicio: '17:00',
  horarioFin: '19:00',
  fechaDia: '8',
  fechaMes: '4',
  fechaAnio: '2027',
  fechaHora: '18:00',
  imageMode: 'upload',
  ahoraLocal: '2027-04-08T10:00',
}

describe('oferta form submission', () => {
  it('normalizes text and decimal values before validation', () => {
    expect(normalizeOfertaFormValues(values)).toEqual({
      ...values,
      nombre_producto: 'Pan del día',
      descripcion: 'Pan recién horneado',
      precio_original: '12.00',
      precio_oferta: '8.50',
      horario_recojo: '17:00 - 19:00 hs',
    })
  })

  it('returns the validated application payload', () => {
    const result = prepareOfertaSubmission(values, validationContext)

    expect(result).toEqual({
      valid: true,
      expirationDate: '2027-04-10',
      payload: {
        nombre_producto: 'Pan del día',
        id_categoria: 'panaderia',
        descripcion: 'Pan recién horneado',
        precio_original: 12,
        precio_oferta: 8.5,
        cantidad_disponible: 4,
        horario_recojo: '17:00 - 19:00 hs',
        fecha_limite: '2027-04-08T18:00',
        imagen_url: '',
        estado: 'disponible',
      },
    })
    expect(result.valid && 'fecha_vencimiento' in result.payload).toBe(false)
  })

  it('returns validation errors without creating a payload', () => {
    const result = prepareOfertaSubmission(
      { ...values, precio_oferta: '13' },
      validationContext,
    )

    expect(result.valid).toBe(false)
    if (result.valid) throw new Error('Se esperaba que el formulario fuera inválido.')
    expect(result.errors.precio_oferta).toBe('Debe ser menor al precio original.')
  })

  it('requires a valid date-only expiration date', () => {
    const missing = prepareOfertaSubmission(
      { ...values, fecha_vencimiento: '' },
      validationContext,
    )
    const invalid = prepareOfertaSubmission(
      { ...values, fecha_vencimiento: '2027-02-29' },
      validationContext,
    )

    expect(missing.valid).toBe(false)
    if (missing.valid) throw new Error('Se esperaba que faltara la fecha de vencimiento.')
    expect(missing.errors.fecha_vencimiento).toBe('Ingresa la fecha de vencimiento del producto.')
    expect(invalid.valid).toBe(false)
    if (invalid.valid) throw new Error('Se esperaba una fecha de vencimiento inválida.')
    expect(invalid.errors.fecha_vencimiento).toBe('Ingresa una fecha de vencimiento válida.')
  })

  it('rejects expired products and preserves today as a valid expiration date', () => {
    const expired = prepareOfertaSubmission(
      { ...values, fecha_vencimiento: '2027-04-07' },
      validationContext,
    )
    const expiresToday = prepareOfertaSubmission(
      { ...values, fecha_vencimiento: '2027-04-08' },
      validationContext,
    )

    expect(expired.valid).toBe(false)
    if (expired.valid) throw new Error('Se esperaba que el producto vencido fuera inválido.')
    expect(expired.errors.fecha_vencimiento)
      .toBe('Fecha de Vencimiento Invalida - Producto Vencido')
    expect(expiresToday.valid).toBe(false)
    if (expiresToday.valid) throw new Error('La fecha límite del mismo día debe ser inválida.')
    expect(expiresToday.errors.fecha_vencimiento).toBeUndefined()
    expect(expiresToday.errors.fecha_limite)
      .toBe('La fecha límite debe ser anterior a la fecha de vencimiento.')
  })

  it('requires the deadline date to be before the expiration date', () => {
    const beforeExpiration = prepareOfertaSubmission(
      { ...values, fecha_limite: '2027-04-09T23:59' },
      validationContext,
    )
    const sameDayAsExpiration = prepareOfertaSubmission(
      { ...values, fecha_limite: '2027-04-10T00:01' },
      validationContext,
    )
    const afterExpiration = prepareOfertaSubmission(
      { ...values, fecha_limite: '2027-04-11T09:00' },
      validationContext,
    )

    expect(beforeExpiration.valid).toBe(true)
    expect(sameDayAsExpiration.valid).toBe(false)
    if (sameDayAsExpiration.valid) throw new Error('Se esperaba que la fecha límite del mismo día fuera inválida.')
    expect(sameDayAsExpiration.errors.fecha_limite)
      .toBe('La fecha límite debe ser anterior a la fecha de vencimiento.')
    expect(afterExpiration.valid).toBe(false)
    if (afterExpiration.valid) throw new Error('Se esperaba que la fecha límite posterior fuera inválida.')
    expect(afterExpiration.errors.fecha_limite)
      .toBe('La fecha límite debe ser anterior a la fecha de vencimiento.')
  })

  it('requires the deadline to be strictly later than the current date and time', () => {
    const sameMoment = prepareOfertaSubmission(
      { ...values, fecha_limite: '2027-04-08T10:00' },
      validationContext,
    )
    const laterMoment = prepareOfertaSubmission(
      { ...values, fecha_limite: '2027-04-08T10:01' },
      validationContext,
    )

    expect(sameMoment.valid).toBe(false)
    if (sameMoment.valid) throw new Error('La fecha límite debe ser posterior al momento actual.')
    expect(sameMoment.errors.fecha_limite).toBe('La fecha límite debe ser posterior al momento actual.')
    expect(laterMoment.valid).toBe(true)
  })
})

describe('calculateOfertaDiscount', () => {
  it('calculates a discount percentage only for valid reduced prices', () => {
    expect(calculateOfertaDiscount('100', '75')).toEqual({ valid: true, percentage: 25 })
    expect(calculateOfertaDiscount('100', '100')).toEqual({ valid: false, percentage: 0 })
    expect(calculateOfertaDiscount('invalid', '75')).toEqual({ valid: false, percentage: 0 })
  })
})
