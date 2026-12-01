import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import {
  CartProvider,
  useAddToCart,
  useCartManagement,
  useCartSummary,
} from '../../src/context/CartContext'
import type { CartItem } from '../../src/types/cart'

afterEach(cleanup)

function wrapper({ children }: { children: ReactNode }) {
  return <CartProvider>{children}</CartProvider>
}

function cartItem(overrides: Partial<Omit<CartItem, 'quantity'>> = {}): Omit<CartItem, 'quantity'> {
  return {
    id: 'offer-1',
    title: 'Pan integral',
    place: 'Panadería Central',
    image: '/pan.jpg',
    price: 5,
    maxStock: 3,
    ...overrides,
  }
}

describe('CartProvider', () => {
  it('agrega, suma cantidades existentes y calcula el total', () => {
    const { result } = renderHook(
      () => ({
        summary: useCartSummary(),
        add: useAddToCart(),
        management: useCartManagement(),
      }),
      { wrapper },
    )

    act(() => result.current.add.addToCart(cartItem(), 2))
    act(() => result.current.add.addToCart(cartItem(), 2))

    expect(result.current.summary.items[0].quantity).toBe(3)
    expect(result.current.summary.totalPrice).toBe(15)
  })

  it('respeta los límites de stock al actualizar y conserva el mínimo de uno', () => {
    const { result } = renderHook(
      () => ({
        summary: useCartSummary(),
        add: useAddToCart(),
        management: useCartManagement(),
      }),
      { wrapper },
    )

    act(() => result.current.add.addToCart(cartItem(), 50))
    act(() => result.current.management.updateQuantity('offer-1', 100))
    expect(result.current.summary.items[0].quantity).toBe(3)

    act(() => result.current.management.updateQuantity('offer-1', -5))
    expect(result.current.summary.items[0].quantity).toBe(1)
  })

  it('retira un producto y permite vaciar todo el carrito', () => {
    const { result } = renderHook(
      () => ({
        summary: useCartSummary(),
        add: useAddToCart(),
        management: useCartManagement(),
      }),
      { wrapper },
    )

    act(() => result.current.add.addToCart(cartItem(), 1))
    act(() => result.current.add.addToCart(cartItem({ id: 'offer-2', title: 'Torta' }), 1))
    act(() => result.current.management.removeFromCart('offer-1'))
    expect(result.current.summary.items.map((item) => item.id)).toEqual(['offer-2'])

    act(() => result.current.management.clearCart())
    expect(result.current.summary.items).toEqual([])
    expect(result.current.summary.totalPrice).toBe(0)
  })
})
