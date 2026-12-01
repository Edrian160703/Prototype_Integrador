import type { MouseEvent } from 'react'
import { useState } from 'react'
import { useCartManagement, useCartSummary } from '../context/CartContext'
import { useAuthSession } from '../context/AuthContext'
import CheckoutModal from './checkout/CheckoutModal'
import Icon from './Icon'
import { formatPEN } from '../utils/currency'

interface CartPanelProps {
  open: boolean
  onClose: () => void
}

export default function CartPanel({ open, onClose }: CartPanelProps) {
  const { items, totalPrice } = useCartSummary()
  const { updateQuantity, removeFromCart } = useCartManagement()
  const { user } = useAuthSession()
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const handleOverlayClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose()
  }

  const handleComprar = () => {
    if (!user) {
      setError('Tenés que iniciar sesión para reservar.')
      return
    }

    setError(null)
    setCheckoutOpen(true)
  }

  return (
    <div className="cart-overlay" onClick={handleOverlayClick}>
      <div className="cart-panel">
        <div className="cart-panel-head">
          <strong>Carrito de compras</strong>
          <button className="modal-close" aria-label="Cerrar" onClick={onClose}>×</button>
        </div>

        {items.length === 0 ? (
          <p className="cart-empty">Todavía no agregaste ninguna reserva.</p>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item) => (
                <div className="cart-item" key={item.id}>
                  <div className="cart-item-img">
                    {item.image ? <img src={item.image} alt={item.title} /> : null}
                  </div>
                  <div className="cart-item-info">
                    <span className="cart-item-title">{item.title}</span>
                    <div className="cart-item-stepper">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label="Restar unidad"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Sumar unidad"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="cart-item-price">{formatPEN(item.price * item.quantity)}</div>
                  <button
                    type="button"
                    className="cart-item-remove"
                    aria-label="Quitar del carrito"
                    onClick={() => removeFromCart(item.id)}
                  >
                    <Icon name="trash" />
                  </button>
                </div>
              ))}
            </div>

            <div className="cart-panel-footer">
              <span>Total</span>
              <strong>{formatPEN(totalPrice)}</strong>
            </div>
            {error && <p className="cart-error">{error}</p>}
            <button
              type="button"
              className="btn btn-primary btn-block cart-checkout-btn"
              onClick={handleComprar}
            >
              Reservar
            </button>
          </>
        )}
      </div>
      {checkoutOpen && (
        <CheckoutModal
          onClose={() => setCheckoutOpen(false)}
          onFinished={onClose}
        />
      )}
    </div>
  )
}
