import {
  collection,
  documentId,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  Timestamp,
  where,
  type Firestore,
} from 'firebase/firestore'
import type {
  CompraReader,
  PurchasePage,
  PurchasePageRequest,
  PurchasePeriodRequest,
} from '../../ports/compraRepository'
import type { CompraDocument, CompraItem } from '../../types/compra'
import { toDate } from './firestoreDates'
import { COMPRAS_COLLECTION } from './FirebaseCompraRecorder'

interface PurchaseAdminAuthorizer {
  assertAdmin(): Promise<void>
}

const DEFAULT_ADMIN_AUTHORIZER: PurchaseAdminAuthorizer = {
  assertAdmin: async () => {
    throw new Error('Las operaciones administrativas requieren autorización.')
  },
}

function mapPurchaseItem(value: unknown): CompraItem | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  if (
    typeof item.id_reserva !== 'string'
    || typeof item.id_oferta !== 'string'
    || typeof item.nombre_producto !== 'string'
    || typeof item.comercio !== 'string'
  ) return null
  return {
    id_reserva: item.id_reserva,
    id_oferta: item.id_oferta,
    nombre_producto: item.nombre_producto,
    comercio: item.comercio,
    cantidad: typeof item.cantidad === 'number' ? item.cantidad : 0,
    precio_unitario: typeof item.precio_unitario === 'number' ? item.precio_unitario : 0,
    subtotal: typeof item.subtotal === 'number' ? item.subtotal : 0,
  }
}

export function mapPurchaseDocument(
  id: string,
  data: Record<string, unknown>,
): CompraDocument | null {
  let fechaCompra: Date
  try {
    fechaCompra = toDate(data.fecha_compra)
  } catch (error) {
    console.warn('[Consulta administrativa de compras] Se omitió un documento con fecha_compra inválida.', {
      documentId: id,
    })
    return null
  }

  const mappedItems = Array.isArray(data.items)
    ? data.items.map(mapPurchaseItem).filter((entry): entry is CompraItem => entry !== null)
    : []

  return {
    id_compra: typeof data.id_compra === 'string' ? data.id_compra : id,
    id_usuario: typeof data.id_usuario === 'string' ? data.id_usuario : '',
    email_usuario: typeof data.email_usuario === 'string' ? data.email_usuario : '',
    nombre_cliente: typeof data.nombre_cliente === 'string' ? data.nombre_cliente : '',
    metodo_pago: data.metodo_pago === 'online' ? 'online' : 'tienda',
    estado_pago: data.estado_pago === 'PAGADO' ? 'PAGADO' : 'PENDIENTE_PAGO_TIENDA',
    referencia_pago: typeof data.referencia_pago === 'string' ? data.referencia_pago : undefined,
    total: typeof data.total === 'number' ? data.total : 0,
    cantidad_items: typeof data.cantidad_items === 'number' ? data.cantidad_items : 0,
    ids_reservas: Array.isArray(data.ids_reservas)
      ? data.ids_reservas.filter((item): item is string => typeof item === 'string')
      : [],
    items: mappedItems,
    fecha_compra: fechaCompra,
  }
}

export class FirebaseCompraReader implements CompraReader {
  constructor(
    private readonly db: Firestore,
    private readonly adminAuthorizer: PurchaseAdminAuthorizer = DEFAULT_ADMIN_AUTHORIZER,
  ) {}

  async countRecent(request: PurchasePeriodRequest): Promise<number> {
    await this.adminAuthorizer.assertAdmin()
    if (
      Number.isNaN(request.since.getTime())
      || Number.isNaN(request.until.getTime())
      || request.since >= request.until
    ) {
      throw new TypeError('El periodo estadístico de compras no es válido.')
    }
    const snapshot = await getCountFromServer(query(
      collection(this.db, COMPRAS_COLLECTION),
      where('fecha_compra', '>=', Timestamp.fromDate(request.since)),
      where('fecha_compra', '<', Timestamp.fromDate(request.until)),
    ))
    return snapshot.data().count
  }

  async listRecent(request: PurchasePageRequest = {}): Promise<PurchasePage> {
    await this.adminAuthorizer.assertAdmin()
    const pageSize = Math.min(100, Math.max(1, request.limit ?? 25))
    let purchaseQuery = query(
      collection(this.db, COMPRAS_COLLECTION),
      where('fecha_compra', '>=', Timestamp.fromMillis(0)),
      orderBy('fecha_compra', 'desc'),
      orderBy(documentId(), 'desc'),
    )

    if (request.cursor) {
      purchaseQuery = query(
        collection(this.db, COMPRAS_COLLECTION),
        where('fecha_compra', '>=', Timestamp.fromMillis(0)),
        orderBy('fecha_compra', 'desc'),
        orderBy(documentId(), 'desc'),
        startAfter(Timestamp.fromDate(new Date(request.cursor.fechaCompra)), request.cursor.id),
      )
    }

    const snapshot = await getDocs(query(purchaseQuery, limit(pageSize + 1)))
    const hasMore = snapshot.docs.length > pageSize
    const documents = snapshot.docs.slice(0, pageSize)
    const validDocuments = documents.flatMap((item) => {
      const purchase = mapPurchaseDocument(item.id, item.data())
      return purchase ? [{ purchase, documentId: item.id }] : []
    })
    const items = validDocuments.map((entry) => entry.purchase)

    const last = validDocuments.at(-1)
    return {
      items,
      nextCursor: hasMore && last
        ? { fechaCompra: last.purchase.fecha_compra.toISOString(), id: last.documentId }
        : null,
    }
  }
}
