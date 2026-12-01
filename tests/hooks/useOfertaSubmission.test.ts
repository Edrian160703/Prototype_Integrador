import { act, cleanup, renderHook } from '@testing-library/react'
import type { FormEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { OfertaFormValidationContext, OfertaFormValues } from '../../src/utils/ofertaFormTypes'

const mocks = vi.hoisted(() => ({
  publishOferta: vi.fn(),
  showError: vi.fn(),
  clearStatus: vi.fn(),
}))

vi.mock('../../src/hooks/usePublicarOferta', () => ({
  default: () => ({
    status: 'idle',
    statusMessage: '',
    saving: false,
    clearStatus: mocks.clearStatus,
    showError: mocks.showError,
    publishOferta: mocks.publishOferta,
  }),
}))

import useOfertaSubmission from '../../src/hooks/useOfertaSubmission'

const values: OfertaFormValues = {
  nombre_producto: 'Pan del día',
  id_categoria: 'panaderia',
  descripcion: 'Pan recién horneado',
  precio_original: '12',
  precio_oferta: '8',
  cantidad_disponible: '4',
  horario_recojo: '17:00 - 19:00 hs',
  fecha_limite: '2030-04-08T18:00',
  fecha_vencimiento: '2030-04-10',
  imagen_url: 'data:image/png;base64,abc',
}

const context: OfertaFormValidationContext = {
  horarioInicio: '17:00',
  horarioFin: '19:00',
  fechaDia: '8',
  fechaMes: '4',
  fechaAnio: '2030',
  fechaHora: '18:00',
  imageMode: 'upload',
  ahoraLocal: '2029-01-01T00:00',
}

const submitEvent = { preventDefault: vi.fn() } as unknown as FormEvent<HTMLFormElement>

describe('useOfertaSubmission', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('does not publish without verified expiration date', async () => {
    const { result } = renderHook(() => useOfertaSubmission({
      getValues: () => values,
      getValidationContext: () => context,
      isExpirationVerified: vi.fn().mockReturnValue(false),
      onPublished: vi.fn(),
    }))

    await act(() => result.current.handleSubmit(submitEvent))

    expect(mocks.publishOferta).not.toHaveBeenCalled()
    expect(mocks.showError).toHaveBeenCalledWith(
      'Sube una foto de la etiqueta y verifica que la fecha de vencimiento coincida.',
    )
  })

  it('publishes the validated payload', async () => {
    const onPublished = vi.fn()
    const { result } = renderHook(() => useOfertaSubmission({
      getValues: () => values,
      getValidationContext: () => context,
      isExpirationVerified: vi.fn().mockReturnValue(true),
      onPublished,
    }))

    await act(() => result.current.handleSubmit(submitEvent))

    expect(mocks.showError).not.toHaveBeenCalled()
    expect(mocks.publishOferta).toHaveBeenCalledWith(
      expect.objectContaining({ fecha_vencimiento: '2030-04-10' }),
      onPublished,
    )
  })

  it('does not publish if the form has errors, even when expiration is verified', async () => {
    const { result } = renderHook(() => useOfertaSubmission({
      getValues: () => ({ ...values, precio_oferta: '4' }),
      getValidationContext: () => context,
      isExpirationVerified: vi.fn().mockReturnValue(true),
      onPublished: vi.fn(),
    }))

    await act(() => result.current.handleSubmit(submitEvent))

    expect(mocks.publishOferta).not.toHaveBeenCalled()
    expect(result.current.errors.precio_oferta).toBeTruthy()
  })
})
