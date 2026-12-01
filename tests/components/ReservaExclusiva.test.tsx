import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const mocks = vi.hoisted(() => ({
  addToCart: vi.fn(),
  authLoading: false,
  getOfertaById: vi.fn(),
  user: null as { uid: string } | null,
}))

vi.mock('../../src/context/ApplicationContext', () => ({
  useOfferDetailsQuery: () => ({ getOfertaById: mocks.getOfertaById }),
}))

vi.mock('../../src/context/AuthContext', () => ({
  useAuthSession: () => ({ user: mocks.user, loading: mocks.authLoading }),
}))

vi.mock('../../src/context/CartContext', () => ({
  useAddToCart: () => ({ addToCart: mocks.addToCart }),
}))

vi.mock('../../src/presentation/OfertaPresenter', () => ({
  toOfertaDetalle: () => ({
    id: 'offer-1',
    image: 'data:image/png;base64,food',
    title: 'Pan integral',
    place: 'La Esquina',
    address: '',
    reference: '',
    distance: 'Lima, Perú',
    discount: '',
    originalPrice: '10.00',
    price: '8.00',
    categoriaChip: 'Panadería',
    descripcion: 'Pan recién horneado',
    categoriaLabel: 'Panadería',
    cantidadDisponible: 3,
    horarioRecojo: '18:00 - 20:00',
    fechaLimite: 'mañana',
    precioOriginal: 10,
    precioOfertaNum: 8,
  }),
}))

import ReservaExclusiva from '../../src/pages/ReservaExclusiva'

function renderReservation(onOpenLogin = vi.fn()) {
  return {
    onOpenLogin,
    ...render(
      <MemoryRouter initialEntries={['/reserva/offer-1']}>
        <Routes>
          <Route
            path="/reserva/:id"
            element={<ReservaExclusiva onOpenLogin={onOpenLogin} />}
          />
        </Routes>
      </MemoryRouter>,
    ),
  }
}

describe('reserva exclusiva', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.authLoading = false
    mocks.user = null
    mocks.getOfertaById.mockResolvedValue({ id: 'offer-1' })
  })

  afterEach(cleanup)

  it('requiere iniciar sesión antes de añadir la oferta al carrito', async () => {
    const { onOpenLogin } = renderReservation()

    const loginButton = await screen.findByRole('button', {
      name: 'Inicia sesión o crea una cuenta para reservar',
    })
    expect(onOpenLogin).toHaveBeenCalledOnce()
    fireEvent.click(loginButton)

    expect(onOpenLogin).toHaveBeenCalledTimes(2)
    expect(mocks.addToCart).not.toHaveBeenCalled()
  })
})
