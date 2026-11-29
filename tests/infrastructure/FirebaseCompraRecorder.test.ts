import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Firestore } from 'firebase/firestore'
import { FirebaseCompraRecorder } from '../../src/infrastructure/firebase/FirebaseCompraRecorder'

const firestoreMocks = vi.hoisted(() => ({
  documents: {} as Record<string, Record<string, unknown>>,
}))

vi.mock('firebase/firestore', () => {
  type Constraint = { field: string; value: unknown }
  type Ref = { path: string; constraints?: Constraint[] }

  class Timestamp {
    constructor(private readonly date: Date) {}

    toDate() {
      return this.date
    }
  }

  const snapshot = (ref: Ref) => {
    const data = firestoreMocks.documents[ref.path]
    return {
      id: ref.path.split('/').pop() ?? '',
      exists: () => data !== undefined,
      data: () => data,
    }
  }

  return {
    Timestamp,
    collection: (_db: object, name: string) => ({ path: name }),
    doc: (parent: { path?: string }, ...segments: string[]) => ({
      path: [parent.path, ...segments].filter(Boolean).join('/'),
    }),
    getDoc: async (ref: Ref) => snapshot(ref),
    getDocs: async (ref: Ref) => {
      const parent = `${ref.path}/`
      const docs = Object.entries(firestoreMocks.documents)
        .filter(([path]) => path.startsWith(parent) && !path.slice(parent.length).includes('/'))
        .filter(([, data]) =>
          (ref.constraints ?? []).every((constraint) => data[constraint.field] === constraint.value),
        )
        .map(([path, data]) => ({
          id: path.slice(parent.length),
          data: () => data,
        }))
      return { docs }
    },
    query: (ref: Ref, ...constraints: Constraint[]) => ({ ...ref, constraints }),
    serverTimestamp: () => new Date('2026-11-29T12:00:00.000Z'),
    setDoc: async (ref: Ref, data: Record<string, unknown>) => {
      firestoreMocks.documents[ref.path] = data
    },
    where: (field: string, _operator: string, value: unknown) => ({ field, value }),
  }
})

function purchaseRecord(id: string, userId: string, date: Date): Record<string, unknown> {
  return {
    id_compra: id,
    id_usuario: userId,
    email_usuario: `${userId}@example.com`,
    nombre_cliente: 'Ada Lovelace',
    dni_cliente: '12345678',
    telefono_cliente: '987654321',
    metodo_pago: 'online',
    estado_pago: 'PAGADO',
    referencia_pago: `receipt-${id}`,
    total: 15,
    cantidad_items: 1,
    ids_reservas: [`reservation-${id}`],
    items: [{
      id_reserva: `reservation-${id}`,
      id_oferta: `offer-${id}`,
      nombre_producto: 'Pan integral',
      comercio: 'La Esquina',
      cantidad: 1,
      precio_unitario: 15,
      subtotal: 15,
    }],
    fecha_compra: date,
  }
}

function setup() {
  return new FirebaseCompraRecorder(
    {} as Firestore,
    { next: () => 'COMPRA_Ada_1' },
  )
}

beforeEach(() => {
  firestoreMocks.documents = {}
})

describe('FirebaseCompraRecorder reads', () => {
  it('lists purchases, retrieves one by ID, and filters purchases by user', async () => {
    const olderDate = new Date('2026-11-27T12:00:00.000Z')
    const newerDate = new Date('2026-11-28T12:00:00.000Z')
    firestoreMocks.documents['compras/purchase-old'] = purchaseRecord(
      'purchase-old',
      'user-1',
      olderDate,
    )
    firestoreMocks.documents['compras/purchase-new'] = purchaseRecord(
      'purchase-new',
      'user-1',
      newerDate,
    )
    firestoreMocks.documents['compras/purchase-other'] = purchaseRecord(
      'purchase-other',
      'user-2',
      new Date('2026-11-29T12:00:00.000Z'),
    )
    const repository = setup()

    const purchases = await repository.listAll()
    expect(purchases.map((purchase) => purchase.id_compra)).toEqual([
      'purchase-other',
      'purchase-new',
      'purchase-old',
    ])
    expect(purchases[1].fecha_compra).toEqual(newerDate)
    expect(purchases[1].items[0].nombre_producto).toBe('Pan integral')

    await expect(repository.getById('purchase-old')).resolves.toMatchObject({
      id_compra: 'purchase-old',
      id_usuario: 'user-1',
      fecha_compra: olderDate,
    })
    await expect(repository.getById('missing')).resolves.toBeNull()

    const userPurchases = await repository.getByUser('user-1')
    expect(userPurchases.map((purchase) => purchase.id_compra)).toEqual([
      'purchase-new',
      'purchase-old',
    ])
  })
})
