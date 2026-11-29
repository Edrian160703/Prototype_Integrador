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
        ...normalizeOfertaFormValues(values),
        precio_original: 12,
        precio_oferta: 8.5,
        cantidad_disponible: 4,
        imagen_verificacion_url: "",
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
