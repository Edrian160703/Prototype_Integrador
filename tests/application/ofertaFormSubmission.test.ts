import { describe, expect, it } from 'vitest'
import {
  normalizeOfertaFormValues,
  prepareOfertaSubmission,
} from '../../src/utils/ofertaFormSubmission'
import { calculateOfertaDiscount } from '../../src/utils/ofertaDiscount'
import { getPriceWarnings } from '../../src/utils/validateOfertaForm'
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
  fecha_vencimiento: '2027-06-01',
  imagen_url: 'data:image/png;base64,abc',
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
      payload: {
        nombre_producto: 'Pan del día',
        id_categoria: values.id_categoria,
        descripcion: 'Pan recién horneado',
        precio_original: 12,
        precio_oferta: 8.5,
        cantidad_disponible: 4,
        horario_recojo: '17:00 - 19:00 hs',
        fecha_limite: values.fecha_limite,
        fecha_vencimiento: values.fecha_vencimiento,
        imagen_url: values.imagen_url,
        estado: 'disponible',
      },
    })
  })

  it('limits the original price to S/ 100 and the offer price to S/ 5 - S/ 50', () => {
    const tooExpensive = prepareOfertaSubmission({ ...values, precio_original: '100.01', precio_oferta: '50' }, validationContext)
    const offerTooLow = prepareOfertaSubmission({ ...values, precio_oferta: '4.99' }, validationContext)
    const offerTooHigh = prepareOfertaSubmission({ ...values, precio_original: '100', precio_oferta: '50.01' }, validationContext)
    const limits = prepareOfertaSubmission({ ...values, precio_original: '100', precio_oferta: '50' }, validationContext)

    expect(tooExpensive).toMatchObject({ valid: false, errors: { precio_original: expect.any(String) } })
    expect(offerTooLow).toMatchObject({ valid: false, errors: { precio_oferta: expect.any(String) } })
    expect(offerTooHigh).toMatchObject({ valid: false, errors: { precio_oferta: expect.any(String) } })
    expect(limits.valid).toBe(true)
  })

  it('requires the product image verified by AI', () => {
    const result = prepareOfertaSubmission({ ...values, imagen_url: '' }, validationContext)

    expect(result).toMatchObject({ valid: false, errors: { imagen_url: expect.any(String) } })
  })

  it('requires a valid expiration date', () => {
    const missing = prepareOfertaSubmission({ ...values, fecha_vencimiento: '' }, validationContext)
    const impossible = prepareOfertaSubmission({ ...values, fecha_vencimiento: '2027-02-30' }, validationContext)

    expect(missing).toMatchObject({ valid: false, errors: { fecha_vencimiento: expect.any(String) } })
    expect(impossible).toMatchObject({ valid: false, errors: { fecha_vencimiento: expect.any(String) } })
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
      { ...values, fecha_limite: '2027-04-09T23:59', fecha_vencimiento: '2027-04-10' },
      validationContext,
    )
    const sameDayAsExpiration = prepareOfertaSubmission(
      { ...values, fecha_limite: '2027-04-10T00:01', fecha_vencimiento: '2027-04-10' },
      validationContext,
    )
    const afterExpiration = prepareOfertaSubmission(
      { ...values, fecha_limite: '2027-04-11T09:00', fecha_vencimiento: '2027-04-10' },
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

describe('price warnings while typing', () => {
  it('avisa de inmediato cuando se supera el máximo', () => {
    expect(getPriceWarnings('500.00', '', false).precio_original).toBeTruthy()
    expect(getPriceWarnings('100', '', false).precio_original).toBeUndefined()
    expect(getPriceWarnings('90', '51', false).precio_oferta).toBeTruthy()
  })

  it('avisa del mínimo del precio de oferta solo al salir del campo', () => {
    expect(getPriceWarnings('40', '4', false).precio_oferta).toBeUndefined()
    expect(getPriceWarnings('40', '4', true).precio_oferta).toBeTruthy()
  })
})
