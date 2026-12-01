import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  items: [{
    id: 'offer-1',
    title: 'Pan integral',
    place: 'La Esquina',
    address: '',
    reference: '',
    image: '',
    price: 8,
    quantity: 1,
    maxStock: 3,
  }],
  removeFromCart: vi.fn(),
  totalPrice: 8,
  updateQuantity: vi.fn(),
  user: null as { uid: string } | null,
}))

vi.mock('../../src/context/CartContext', () => ({
  useCartManagement: () => ({
    updateQuantity: mocks.updateQuantity,
    removeFromCart: mocks.removeFromCart,
  }),
  useCartSummary: () => ({
    items: mocks.items,
    totalPrice: mocks.totalPrice,
  }),
}))

vi.mock('../../src/context/AuthContext', () => ({
  useAuthSession: () => ({ user: mocks.user }),
}))

import CartPanel from '../../src/components/CartPanel'

describe('CartPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.user = null
  })

  afterEach(cleanup)

  it('cierra el carrito y abre el acceso de sesión antes de reservar', () => {
    const onClose = vi.fn()
    const onOpenLogin = vi.fn()
    render(
      <CartPanel open onClose={onClose} onOpenLogin={onOpenLogin} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Reservar' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(onOpenLogin).toHaveBeenCalledOnce()
  })
})
