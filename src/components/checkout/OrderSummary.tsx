import type { CartItem } from '../../types/cart'
import { formatPEN } from '../../utils/currency'

interface OrderSummaryProps {
  items: CartItem[]
  total: number
}

export default function OrderSummary({ items, total }: OrderSummaryProps) {
  return (
    <section className="checkout-summary" aria-label="Resumen del pedido">
      <h3>Resumen del pedido</h3>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <span className="checkout-summary-name">
              {item.title} <small>× {item.quantity}</small>
            </span>
            <span>{formatPEN(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <div className="checkout-summary-total">
        <span>Total</span>
        <strong>{formatPEN(total)}</strong>
      </div>
    </section>
  )
}
