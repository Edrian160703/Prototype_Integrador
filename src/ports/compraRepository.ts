import type { CompraDocument, NuevaCompra } from '../types/compra'

export type { NuevaCompra } from '../types/compra'

/** Registra una compra y devuelve su ID (COMPRA_<nombre>_<id>). */
export interface CompraRecorder {
  record(compra: NuevaCompra): Promise<string>
}

export interface PurchasePageCursor {
  fechaCompra: string
  id: string
}

export interface PurchasePageRequest {
  limit?: number
  cursor?: PurchasePageCursor
}

export interface PurchasePage {
  items: CompraDocument[]
  nextCursor: PurchasePageCursor | null
}

export interface PurchasePeriodRequest {
  since: Date
  until: Date
}

/** Consulta administrativa separada de la escritura de compras. */
export interface CompraReader {
  listRecent(request?: PurchasePageRequest): Promise<PurchasePage>
  countRecent(request: PurchasePeriodRequest): Promise<number>
}
