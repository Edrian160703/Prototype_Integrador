import { useEffect, useState } from 'react'
import { usePurchaseAdminQuery } from '../context/ApplicationContext'
import type { CompraDocument } from '../types/compra'

export default function useAdminPurchases() {
  const { getAllPurchasesForAdmin } = usePurchaseAdminQuery()
  const [purchases, setPurchases] = useState<CompraDocument[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadPurchases() {
      try {
        const records = await getAllPurchasesForAdmin()
        if (active) setPurchases(records)
      } catch (error) {
        console.error('No se pudieron cargar las compras administrativas.', error)
        if (active) setLoadError('No pudimos cargar las compras desde Firestore.')
      }
    }

    void loadPurchases()
    return () => {
      active = false
    }
  }, [getAllPurchasesForAdmin])

  return { purchases, loadError }
}
