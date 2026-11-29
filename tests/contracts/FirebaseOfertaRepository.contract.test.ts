import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Firestore } from 'firebase/firestore'
import { FirebaseOfertaRepository } from '../../src/infrastructure/firebase/FirebaseOfertaRepository'
import type { OfertaPayload } from '../../src/types/oferta'

const firestoreMocks = vi.hoisted(() => ({
  documents: {} as Record<string, Record<string, unknown>>,
  lastReadPath: '',
  lastReadConstraints: [] as Array<{ kind: string; field: string }>,
}))

vi.mock('firebase/firestore', () => {
  type Constraint = { kind: string; field: string; direction?: 'asc' | 'desc' }
  type Ref = { path: string; constraints?: Constraint[] }
  type Write = { kind: 'set' | 'update'; ref: Ref; data: Record<string, unknown> }

  class Timestamp {
    constructor(private readonly date: Date) {}

    static fromDate(date: Date) {
      return new Timestamp(date)
    }

    toDate() {
      return this.date
    }
  }

  const snapshot = (ref: Ref) => {
    const data = firestoreMocks.documents[ref.path]
    return {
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
      firestoreMocks.lastReadPath = ref.path
      firestoreMocks.lastReadConstraints = ref.constraints ?? []
      const entries = Object.entries(firestoreMocks.documents)
        .filter(([path]) => {
          const parent = `${ref.path}/`
          return path.startsWith(parent) && !path.slice(parent.length).includes('/')
        })
        .filter(([, data]) =>
          (ref.constraints ?? [])
            .filter((constraint) => constraint.kind === 'orderBy')
            .every((constraint) => data[constraint.field] !== undefined),
        )
      const ordering = (ref.constraints ?? []).find((constraint) => constraint.kind === 'orderBy')
      if (ordering) {
        entries.sort(([, left], [, right]) => {
          const difference =
            new Date(right[ordering.field] as Date).getTime() -
            new Date(left[ordering.field] as Date).getTime()
          return ordering.direction === 'asc' ? -difference : difference
        })
      }

      return {
        docs: entries.map(([path, data]) => ({
          id: path.slice(ref.path.length + 1),
          data: () => data,
        })),
      }
    },
    orderBy: (field: string, direction: 'asc' | 'desc' = 'asc') => ({
      kind: 'orderBy',
      field,
      direction,
    }),
    query: (ref: Ref, ...constraints: Constraint[]) => ({ ...ref, constraints }),
    runTransaction: async (_db: object, callback: (transaction: {
      get: (ref: Ref) => Promise<ReturnType<typeof snapshot>>
      set: (ref: Ref, data: Record<string, unknown>) => void
      update: (ref: Ref, data: Record<string, unknown>) => void
    }) => Promise<unknown>) => {
      const writes: Write[] = []
      const result = await callback({
        get: async (ref) => snapshot(ref),
        set: (ref, data) => writes.push({ kind: 'set', ref, data }),
        update: (ref, data) => writes.push({ kind: 'update', ref, data }),
      })
      for (const write of writes) {
        firestoreMocks.documents[write.ref.path] = write.kind === 'set'
          ? write.data
          : { ...firestoreMocks.documents[write.ref.path], ...write.data }
      }
      return result
    },
    serverTimestamp: () => new Date('2026-01-01T00:00:00.000Z'),
    where: (field: string) => ({ kind: 'where', field }),
  }
})

const payload: Omit<OfertaPayload, 'estado'> = {
  nombre_producto: 'Pan integral',
  id_categoria: 'panaderia',
  descripcion: 'Pan recién horneado',
  precio_original: 16,
  precio_oferta: 10,
  cantidad_disponible: 3,
  horario_recojo: '18:00 - 20:00 hs',
  fecha_limite: '2027-05-09T19:00',
  imagen_url: 'https://example.com/pan.jpg',
}

function setup(ids = ['movement-12345678']) {
  const idGenerator = { next: () => ids.shift() ?? 'unexpected-id' }
  return new FirebaseOfertaRepository({} as Firestore, idGenerator)
}

function seedUnlinkedProduct() {
  firestoreMocks.documents['productos/product-1'] = {
    id_producto: 'product-1',
    id_comercio: 'store-1',
    stock: payload.cantidad_disponible,
    estado: 'activo',
    inventory_version: 1,
    inventory_offer_id: null,
  }
}

function seedManagedOffer() {
  firestoreMocks.documents['productos/product-1'] = {
    id_producto: 'product-1',
    id_comercio: 'store-1',
    stock: 5,
    estado: 'activo',
    inventory_version: 1,
    inventory_offer_id: 'offer-1',
  }
  firestoreMocks.documents['ofertas/offer-1'] = {
    ...payload,
    id_producto: 'product-1',
    id_comercio: 'store-1',
    cantidad_disponible: 5,
    estado: 'disponible',
    inventory_version: 1,
  }
}

beforeEach(() => {
  firestoreMocks.documents = {}
  firestoreMocks.lastReadPath = ''
  firestoreMocks.lastReadConstraints = []
})

describe('FirebaseOfertaRepository Spark transactions', () => {
  it('lists Firebase offers with and without createdAt while excluding archived documents', async () => {
    const fechaLimite = new Date('2027-01-01T12:00:00.000Z')
    firestoreMocks.documents['ofertas/offer-new'] = {
      ...payload,
      id_producto: 'product-new',
      id_comercio: 'store-1',
      estado: 'disponible',
      createdAt: new Date('2026-03-01T12:00:00.000Z'),
      fecha_limite: fechaLimite,
    }
    firestoreMocks.documents['ofertas/offer-legacy'] = {
      ...payload,
      id_producto: 'product-legacy',
      id_comercio: 'store-1',
      estado: 'agotada',
      fecha_limite: new Date('2026-01-01T12:00:00.000Z'),
    }
    firestoreMocks.documents['ofertas/offer-archived'] = {
      ...payload,
      id_producto: 'product-archived',
      id_comercio: 'store-1',
      estado: 'archivada',
      createdAt: new Date('2026-04-01T12:00:00.000Z'),
      fecha_limite: fechaLimite,
    }

    const offers = await setup().listAll()

    expect(offers.map((offer) => offer.id)).toEqual([
      'offer-new',
      'offer-legacy',
    ])
    expect(offers[0].data.estado).toBe('disponible')
    expect(offers[1].data.estado).toBe('agotada')
    expect(firestoreMocks.lastReadPath).toBe('ofertas')
    expect(firestoreMocks.lastReadConstraints).toEqual([])
  })

  it('lists offers ordered by createdAt without returning archived offers', async () => {
    firestoreMocks.documents['ofertas/offer-old'] = {
      ...payload,
      id_producto: 'product-old',
      id_comercio: 'store-1',
      estado: 'disponible',
      createdAt: new Date('2026-01-01T12:00:00.000Z'),
    }
    firestoreMocks.documents['ofertas/offer-new'] = {
      ...payload,
      id_producto: 'product-new',
      id_comercio: 'store-1',
      estado: 'disponible',
      createdAt: new Date('2026-03-01T12:00:00.000Z'),
    }
    firestoreMocks.documents['ofertas/offer-archived'] = {
      ...payload,
      id_producto: 'product-archived',
      id_comercio: 'store-1',
      estado: 'archivada',
      createdAt: new Date('2026-04-01T12:00:00.000Z'),
    }

    const offers = await setup().listAllOrdered()

    expect(offers.map((offer) => offer.id)).toEqual(['offer-new', 'offer-old'])
    expect(firestoreMocks.lastReadConstraints).toEqual([
      { kind: 'orderBy', field: 'createdAt', direction: 'desc' },
    ])
  })

  it('creates the offer, links the product and writes an immutable movement atomically', async () => {
    seedUnlinkedProduct()
    const repository = setup()

    await expect(repository.create(
      'store-1',
      { ...payload, estado: 'disponible' },
      'product-1',
      'offer-1',
    )).resolves.toBe('offer-1')

    expect(firestoreMocks.documents['productos/product-1'].inventory_offer_id).toBe('offer-1')
    expect(firestoreMocks.documents['ofertas/offer-1']).toMatchObject({
      id_producto: 'product-1',
      id_comercio: 'store-1',
      cantidad_disponible: 3,
      createdAt: expect.any(Date),
      inventory_version: 1,
    })
    expect(firestoreMocks.documents['inventario_movimientos/movement-12345678'])
      .toMatchObject({ tipo: 'oferta_vinculada', uid: 'store-1' })
  })

  it('updates offer and product inventory together and archives offers without deleting them', async () => {
    seedManagedOffer()
    const repository = setup(['movement-12345678', 'movement-abcdefgh'])

    await repository.updateOwned('offer-1', 'store-1', {
      ...payload,
      cantidad_disponible: 3,
    })
    expect(firestoreMocks.documents['productos/product-1'].stock).toBe(3)
    expect(firestoreMocks.documents['ofertas/offer-1'].cantidad_disponible).toBe(3)
    expect(firestoreMocks.documents['inventario_movimientos/movement-12345678'])
      .toMatchObject({ tipo: 'stock_ajustado', cantidad: 3 })

    await repository.deleteOwned('offer-1', 'store-1')
    expect(firestoreMocks.documents['ofertas/offer-1'].estado).toBe('archivada')
    expect(firestoreMocks.documents['ofertas/offer-1'].archivedAt).toBeInstanceOf(Date)
  })

  it('blocks legacy or mismatched inventory without writing', async () => {
    firestoreMocks.documents['productos/product-1'] = {
      id_producto: 'product-1',
      id_comercio: 'store-1',
      stock: 5,
      estado: 'activo',
    }
    const repository = setup()

    await expect(repository.create(
      'store-1',
      { ...payload, estado: 'disponible' },
      'product-1',
      'offer-1',
    )).rejects.toThrow('vincular una oferta')
    expect(firestoreMocks.documents['ofertas/offer-1']).toBeUndefined()
    expect(firestoreMocks.documents['inventario_movimientos/movement-12345678']).toBeUndefined()
  })
})
