import { useEffect, useState } from 'react'
import { usePurchaseAdminQuery } from '../context/ApplicationContext'
import type { CompraDocument } from '../types/compra'
import type { PurchasePageCursor } from '../ports/compraRepository'

const PAGE_SIZE = 25

export default function useAdminPurchases() {
  const { listPurchases, countPurchases } = usePurchaseAdminQuery()
  const [purchases, setPurchases] = useState<CompraDocument[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [cursor, setCursor] = useState<PurchasePageCursor | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [periodCount, setPeriodCount] = useState<number | null>(null)
  const [periodCountError, setPeriodCountError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadFirstPage() {
      setPurchases(null)
      setLoadError(null)
      try {
        const page = await listPurchases({ limit: PAGE_SIZE })
        if (active) {
          setPurchases(page.items)
          setCursor(page.nextCursor)
          setHasMore(page.nextCursor !== null)
        }
      } catch (error) {
        console.error('No se pudieron cargar las compras administrativas.', error)
        if (active) {
          setPurchases([])
          setLoadError('No pudimos cargar las compras desde Firestore.')
        }
      }
    }

    async function loadPeriodCount() {
      const now = new Date()
      const since = new Date(now)
      since.setHours(0, 0, 0, 0)
      since.setDate(since.getDate() - 6)
      const until = new Date(now)
      until.setHours(0, 0, 0, 0)
      until.setDate(until.getDate() + 1)
      setPeriodCountError(null)
      try {
        const count = await countPurchases({ since, until })
        if (active) setPeriodCount(count)
      } catch (error) {
        console.error('No se pudo contar las compras recientes.', error)
        if (active) setPeriodCountError('No pudimos cargar el total de compras recientes.')
      }
    }

    void Promise.all([loadFirstPage(), loadPeriodCount()])

    return () => {
      active = false
    }
  }, [countPurchases, listPurchases])

  async function loadMore() {
    if (!cursor || isLoadingMore) return
    setIsLoadingMore(true)
    try {
      const page = await listPurchases({ limit: PAGE_SIZE, cursor })
      setPurchases((current) => [...(current ?? []), ...page.items])
      setCursor(page.nextCursor)
      setHasMore(page.nextCursor !== null)
    } catch (error) {
      console.error('No se pudo cargar otra página de compras administrativas.', error)
      setLoadError('No pudimos cargar más compras desde Firestore.')
    } finally {
      setIsLoadingMore(false)
    }
  }

  return {
    purchases,
    loadError,
    periodCount,
    periodCountError,
    hasMore,
    isLoadingMore,
    loadMore,
  }
}
