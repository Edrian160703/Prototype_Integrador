import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Firestore,
} from 'firebase/firestore'
import type { CompraReader, CompraRecorder } from '../../ports/compraRepository'
import type { NamedIdGenerator } from '../../ports/idGenerator'
import type { CompraDocument, CompraItem, NuevaCompra } from '../../types/compra'
import { toDate } from './firestoreDates'

export const COMPRAS_COLLECTION = 'compras'

/** Guarda compras y las consulta respetando las reglas de acceso de Firestore. */
export class FirebaseCompraRecorder implements CompraRecorder, CompraReader {
  constructor(
    private readonly db: Firestore,
    private readonly purchaseIds: NamedIdGenerator,
  ) {}

  async record(compra: NuevaCompra): Promise<string> {
    if (!compra.idUsuario.trim() || !compra.emailUsuario.trim()) {
      throw new Error('Debes iniciar sesión para registrar la compra.')
    }
    if (compra.items.length === 0) throw new Error('La compra no tiene productos.')

    const purchaseId = this.purchaseIds.next(
      compra.nombreUsuario?.trim() || compra.emailUsuario.split('@')[0],
    )

    await setDoc(doc(collection(this.db, COMPRAS_COLLECTION), purchaseId), {
      id_compra: purchaseId,
      id_usuario: compra.idUsuario,
      email_usuario: compra.emailUsuario,
      nombre_cliente: compra.customer.nombre.trim(),
      dni_cliente: compra.customer.dni,
      telefono_cliente: compra.customer.telefono,
      metodo_pago: compra.metodoPago,
      estado_pago: compra.estadoPago,
      ...(compra.referenciaPago ? { referencia_pago: compra.referenciaPago } : {}),
      total: compra.total,
      cantidad_items: compra.items.reduce((sum, item) => sum + item.cantidad, 0),
      ids_reservas: compra.items.map((item) => item.id_reserva),
      items: compra.items,
      fecha_compra: serverTimestamp(),
    })

    return purchaseId
  }

  async listAll(): Promise<CompraDocument[]> {
    const snapshot = await getDocs(collection(this.db, COMPRAS_COLLECTION))
    return snapshot.docs
      .map((item) => mapCompraDocument(item.id, item.data()))
      .sort((left, right) => right.fecha_compra.getTime() - left.fecha_compra.getTime())
  }

  async getById(id: string): Promise<CompraDocument | null> {
    if (!id.trim()) throw new Error('El identificador de la compra no es válido.')
    const snapshot = await getDoc(doc(this.db, COMPRAS_COLLECTION, id))
    return snapshot.exists()
      ? mapCompraDocument(snapshot.id, snapshot.data())
      : null
  }

  async getByUser(idUsuario: string): Promise<CompraDocument[]> {
    if (!idUsuario.trim()) throw new Error('El identificador del usuario no es válido.')
    const snapshot = await getDocs(query(
      collection(this.db, COMPRAS_COLLECTION),
      where('id_usuario', '==', idUsuario),
    ))
    return snapshot.docs
      .map((item) => mapCompraDocument(item.id, item.data()))
      .sort((left, right) => right.fecha_compra.getTime() - left.fecha_compra.getTime())
  }
}

function mapCompraDocument(id: string, data: Record<string, unknown>): CompraDocument {
  const metodoPago = data.metodo_pago
  if (metodoPago !== 'tienda' && metodoPago !== 'online') {
    throw new TypeError(`El método de pago de la compra ${id} no es válido.`)
  }
  const estadoPago = data.estado_pago
  if (estadoPago !== 'PENDIENTE_PAGO_TIENDA' && estadoPago !== 'PAGADO') {
    throw new TypeError(`El estado de pago de la compra ${id} no es válido.`)
  }
  if (!isStringArray(data.ids_reservas)) {
    throw new TypeError(`Las reservas de la compra ${id} no son válidas.`)
  }
  if (!Array.isArray(data.items)) {
    throw new TypeError(`Los artículos de la compra ${id} no son válidos.`)
  }

  return {
    id_compra: requiredString(data.id_compra ?? id, 'id_compra', id),
    id_usuario: requiredString(data.id_usuario, 'id_usuario', id),
    email_usuario: requiredString(data.email_usuario, 'email_usuario', id),
    nombre_cliente: requiredString(data.nombre_cliente, 'nombre_cliente', id),
    dni_cliente: requiredString(data.dni_cliente, 'dni_cliente', id),
    telefono_cliente: requiredString(data.telefono_cliente, 'telefono_cliente', id),
    metodo_pago: metodoPago,
    estado_pago: estadoPago,
    ...(typeof data.referencia_pago === 'string'
      ? { referencia_pago: data.referencia_pago }
      : {}),
    total: requiredNumber(data.total, 'total', id),
    cantidad_items: requiredNumber(data.cantidad_items, 'cantidad_items', id),
    ids_reservas: data.ids_reservas,
    items: data.items.map((item) => mapCompraItem(item, id)),
    fecha_compra: toDate(data.fecha_compra),
  }
}

function requiredString(value: unknown, field: string, documentId: string): string {
  if (typeof value !== 'string') {
    throw new TypeError(`El campo ${field} de la compra ${documentId} no es válido.`)
  }
  return value
}

function requiredNumber(value: unknown, field: string, documentId: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`El campo ${field} de la compra ${documentId} no es válido.`)
  }
  return value
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function mapCompraItem(value: unknown, documentId: string): CompraItem {
  if (!isRecord(value)) {
    throw new TypeError(`Un artículo de la compra ${documentId} no es válido.`)
  }
  return {
    id_reserva: requiredString(value.id_reserva, 'items.id_reserva', documentId),
    id_oferta: requiredString(value.id_oferta, 'items.id_oferta', documentId),
    nombre_producto: requiredString(value.nombre_producto, 'items.nombre_producto', documentId),
    comercio: requiredString(value.comercio, 'items.comercio', documentId),
    cantidad: requiredNumber(value.cantidad, 'items.cantidad', documentId),
    precio_unitario: requiredNumber(value.precio_unitario, 'items.precio_unitario', documentId),
    subtotal: requiredNumber(value.subtotal, 'items.subtotal', documentId),
  }
}
