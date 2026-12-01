import type {
  OfertaDocument,
  OfertaPayload,
  ProductExpirationEvidenceMetadata,
} from '../types/oferta'

export interface OfertaCreator {
  create(
    uid: string,
    payload: OfertaPayload,
    idProducto: string,
    idOferta?: string,
    expirationEvidence?: ProductExpirationEvidenceMetadata,
  ): Promise<string>
}

export interface OfertaByIdReader {
  getById(id: string): Promise<{ id: string; data: OfertaDocument } | null>
}

export interface OfertaListReader {
  listAll(): Promise<Array<{ id: string; data: OfertaDocument }>>
  listByLimitDate(): Promise<Array<{ id: string; data: OfertaDocument }>>
  countCreatedSince(since: Date, until: Date): Promise<number>
}

export interface OfertaOwnerReader {
  listByOwner(uid: string): Promise<Array<{ id: string; data: OfertaDocument }>>
}

export interface OfertaWriter {
  updateOwned(id: string, uid: string, payload: Omit<OfertaPayload, 'estado'>): Promise<void>
  deleteOwned(id: string, uid: string): Promise<void>
}
