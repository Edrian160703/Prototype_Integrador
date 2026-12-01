import type {
  OfertaByIdReader,
  OfertaCreator,
  OfertaListReader,
  OfertaOwnerReader,
  OfertaWriter,
} from '../ports/ofertaRepository'
import type { ComercioReader } from '../ports/comercioRepository'
import type {
  ProductoByIdReader,
  ProductoCreator,
} from '../ports/productoRepository'
import type { IdGenerator, NamedIdGenerator } from '../ports/idGenerator'
import type {
  CreateOfertaParams,
  OfertaConComercio,
  OfertaDocument,
  OfertaPayload,
  OwnedOferta,
} from '../types/oferta'

export function createOferta(
  repository: OfertaCreator,
  { uid, payload }: CreateOfertaParams,
  idGenerator: IdGenerator,
  offerIds: NamedIdGenerator,
): Promise<string> {
  const idProducto = idGenerator.next()
  return repository.create(uid, payload, idProducto, offerIds.next(payload.nombre_producto))
}

export async function createOfertaConProducto(
  { uid, payload }: CreateOfertaParams,
  productoCreator: ProductoCreator,
  ofertaCreator: OfertaCreator,
  offerIds: NamedIdGenerator,
): Promise<string> {
  const idProducto = await productoCreator.create(
    {
      nombre_producto: payload.nombre_producto,
      id_categoria: payload.id_categoria,
      descripcion: payload.descripcion,
      precio_original: payload.precio_original,
      stock: payload.cantidad_disponible,
      imagen_url: payload.imagen_url,
      estado: 'activo',
    },
    uid,
  )
  return ofertaCreator.create(uid, payload, idProducto, offerIds.next(payload.nombre_producto))
}

async function enrichOfertas(
  ofertas: Array<{ id: string; data: OfertaDocument }>,
  comercios: ComercioReader,
): Promise<OfertaConComercio[]> {
  const cache = new Map<string, Promise<Awaited<ReturnType<ComercioReader['getCommerceById']>>>>()

  return Promise.all(ofertas.map(async ({ id, data }) => {
    if (!cache.has(data.id_comercio)) cache.set(data.id_comercio, comercios.getCommerceById(data.id_comercio))
    return { id, data, comercio: await cache.get(data.id_comercio)! }
  }))
}

export async function getOfertas(
  repository: OfertaListReader,
  comercios: ComercioReader,
): Promise<OfertaConComercio[]> {
  return enrichOfertas(await repository.listAll(), comercios)
}

export async function getOfertasVigentes(
  repository: OfertaListReader,
  comercios: ComercioReader,
  productos: ProductoByIdReader,
): Promise<OfertaConComercio[]> {
  const offers = await repository.listByLimitDate()
  const productCache = new Map<string, ReturnType<ProductoByIdReader['getById']>>()
  const visibleOffers = await Promise.all(offers.map(async (offer) => {
    let productLookup = productCache.get(offer.data.id_producto)
    if (!productLookup) {
      productLookup = productos.getById(offer.data.id_producto)
      productCache.set(offer.data.id_producto, productLookup)
    }

    const product = await productLookup
    return product?.estado === 'activo' && offer.data.estado === 'disponible' ? offer : null
  }))

  return enrichOfertas(
    visibleOffers.filter((offer): offer is (typeof offers)[number] => offer !== null),
    comercios,
  )
}

export function countOfertasCreadasDesde(
  repository: OfertaListReader,
  since: Date,
  until: Date,
): Promise<number> {
  return repository.countCreatedSince(since, until)
}

export async function getOfertaById(
  idOferta: string,
  repository: OfertaByIdReader,
  comercios: ComercioReader,
): Promise<OfertaConComercio | null> {
  const oferta = await repository.getById(idOferta)
  if (!oferta) return null
  const comercio = await comercios.getCommerceById(oferta.data.id_comercio)
  return { ...oferta, comercio }
}

export async function getOfertasByOwner(repository: OfertaOwnerReader, uid: string): Promise<OwnedOferta[]> {
  return repository.listByOwner(uid)
}

export function updateOferta(
  repository: OfertaWriter,
  id: string,
  uid: string,
  payload: Omit<OfertaPayload, 'estado'>,
): Promise<void> {
  return repository.updateOwned(id, uid, payload)
}

export function deleteOferta(repository: OfertaWriter, id: string, uid: string): Promise<void> {
  return repository.deleteOwned(id, uid)
}

export type { OfertaDocument }
