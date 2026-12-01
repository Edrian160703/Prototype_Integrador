import { useEffect, useState } from 'react'
import { useOfferListQuery } from '../context/ApplicationContext'
import type { OfertaConComercio } from '../types/oferta'

export default function useAdminOffers() {
  const { getOfertas, countOfertasCreadasDesde } = useOfferListQuery()
  const [offers, setOffers] = useState<OfertaConComercio[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [createdCount, setCreatedCount] = useState<number | null>(null)
  const [countError, setCountError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function loadOffers() {
      try {
        const records = await getOfertas()
        if (active) setOffers(records)
      } catch (error) {
        console.error('No se pudieron cargar las ofertas del panel administrativo.', error)
        if (active) setLoadError('No pudimos cargar las ofertas desde Firestore.')
      }
    }

    async function loadCreatedCount() {
      const now = new Date()
      const since = new Date(now)
      since.setHours(0, 0, 0, 0)
      since.setDate(since.getDate() - 6)
      const until = new Date(now)
      until.setHours(0, 0, 0, 0)
      until.setDate(until.getDate() + 1)
      try {
        const count = await countOfertasCreadasDesde(since, until)
        if (active) setCreatedCount(count)
      } catch (error) {
        console.error('No se pudo contar las ofertas recientes.', error)
        if (active) setCountError('No pudimos cargar el total de ofertas recientes.')
      }
    }

    void Promise.all([loadOffers(), loadCreatedCount()])
    return () => {
      active = false
    }
  }, [countOfertasCreadasDesde, getOfertas])

  return { offers, loadError, createdCount, countError }
}
