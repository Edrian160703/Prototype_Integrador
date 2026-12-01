import type { PurchaseAdminQueryApplication } from '../application/contracts'
import type { CompraReader } from '../ports/compraRepository'

export function createPurchaseServices(
  getRepository: () => Promise<CompraReader>,
): PurchaseAdminQueryApplication {
  return {
    listPurchases: async (request) => (await getRepository()).listRecent(request),
    countPurchases: async (request) => (await getRepository()).countRecent(request),
  }
}
