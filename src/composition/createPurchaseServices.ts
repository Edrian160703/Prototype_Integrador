import type { PurchaseAdminQueryApplication } from '../application/contracts'
import type { CompraReader } from '../ports/compraRepository'

export function createPurchaseServices(
  getRepository: () => Promise<CompraReader>,
): PurchaseAdminQueryApplication {
  return {
    getAllPurchasesForAdmin: async () => (await getRepository()).listAll(),
  }
}
