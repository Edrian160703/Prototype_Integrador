import type {
  OfertaByIdReader,
  OfertaCreator,
  OfertaListReader,
  OfertaOwnerReader,
  OfertaWriter,
} from '../ports/ofertaRepository'
import type { ComercioReader } from '../ports/comercioRepository'
import type { ProductoCreator } from '../ports/productoRepository'
import type { IdGenerator, NamedIdGenerator } from '../ports/idGenerator'
import type {
  CreateOfertaParams,
  OfertaConComercio,
  OfertaDocument,
  OfertaPayload,
  OwnedOferta,
  ProductExpirationEvidenceMetadata,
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
  ofertaCreator: OfertaCreator & OfertaByIdReader,
  offerIds: NamedIdGenerator,
  expirationEvidence?: ProductExpirationEvidenceMetadata,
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
  const offerId = offerIds.next(payload.nombre_producto)
  try {
    return await ofertaCreator.create(
      uid,
      payload,
      idProducto,
      offerId,
      expirationEvidence,
    )
  } catch (error) {
    let existingOffer: Awaited<ReturnType<OfertaByIdReader['getById']>>
    try {
      existingOffer = await ofertaCreator.getById(offerId)
    } catch (verificationError) {
      console.error('[Publicación de oferta] No se pudo confirmar si la transacción llegó a completarse.', verificationError)
      throw new PublicationCommitUnknownError()
    }

    if (
      existingOffer?.data.id_producto === idProducto &&
      existingOffer.data.id_comercio === uid
    ) {
      return offerId
    }

    try {
      await productoCreator.rollbackUnlinked(idProducto, uid)
    } catch (rollbackError) {
      console.error('[Publicación de oferta] No se pudo archivar el producto sin oferta.', rollbackError)
      throw new PublicationCommitUnknownError()
    }
    throw error
  }
}

export class PublicationCommitUnknownError extends Error {
  constructor() {
    super('No se pudo confirmar el resultado de la publicación. Las imágenes se conservaron para evitar referencias rotas; vuelve a consultar tus publicaciones antes de reintentar.')
    this.name = 'PublicationCommitUnknownError'
  }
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
): Promise<OfertaConComercio[]> {
  return enrichOfertas(await repository.listByLimitDate(), comercios)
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
