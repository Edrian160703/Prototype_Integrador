import type { CheckoutCustomer, EstadoPago, MetodoPago } from './checkout'

/** Una línea de la compra: apunta a la reserva que se creó para ese producto. */
export interface CompraItem {
  id_reserva: string
  id_oferta: string
  nombre_producto: string
  comercio: string
  cantidad: number
  precio_unitario: number
  subtotal: number
}

/** Lo que la capa de aplicación entrega para registrar una compra ya confirmada. */
export interface NuevaCompra {
  idUsuario: string
  emailUsuario: string
  /** Se usa para armar el ID legible: COMPRA_<nombre>_<id>. */
  nombreUsuario?: string | null
  customer: CheckoutCustomer
  metodoPago: MetodoPago
  estadoPago: EstadoPago
  referenciaPago?: string
  total: number
  items: CompraItem[]
}

export interface CompraDocument {
  id_compra: string
  id_usuario: string
  email_usuario: string
  nombre_cliente: string
  dni_cliente: string
  telefono_cliente: string
  metodo_pago: MetodoPago
  estado_pago: EstadoPago
  referencia_pago?: string
  total: number
  cantidad_items: number
  ids_reservas: string[]
  items: CompraItem[]
  fecha_compra: Date
}
