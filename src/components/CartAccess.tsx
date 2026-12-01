import { lazy, Suspense, useState } from 'react'
import { useCartCount } from '../context/CartContext'
import { useUserProfile } from '../context/AuthContext'
import Icon from './Icon'

const CartPanel = lazy(() => import('./CartPanel'))

export default function CartAccess({ onOpenLogin }: { onOpenLogin: () => void }) {
  const { totalItems } = useCartCount()
  const { profile } = useUserProfile()
  const [cartOpen, setCartOpen] = useState(false)

  if (profile?.role === 'store') return null

  return (
    <>
      <button
        className="cart-fab"
        aria-label="Carrito de compras"
        onClick={() => setCartOpen(true)}
      >
        <Icon name="shoppingCart" size={22} />
        {totalItems > 0 && <span className="cart-count">{totalItems}</span>}
      </button>
      {cartOpen && (
        <Suspense fallback={null}>
          <CartPanel
            open
            onClose={() => setCartOpen(false)}
            onOpenLogin={onOpenLogin}
          />
        </Suspense>
      )}
    </>
  )
}
