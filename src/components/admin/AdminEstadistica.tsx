import type { ManagedAccount } from '../../ports/accountRepository'
import type { CompraDocument } from '../../types/compra'
import type { OfertaConComercio } from '../../types/oferta'
import type { ReservaDocument } from '../../types/reserva'

const DAY_COUNT = 7

interface AdminEstadisticaProps {
  reservations: ReservaDocument[] | null
  reservationsError: string | null
  offers: OfertaConComercio[] | null
  offersError: string | null
  offersCreatedCount?: number | null
  offersCreatedCountError?: string | null
  purchases: CompraDocument[] | null
  purchasesError: string | null
  purchasesPeriodCount?: number | null
  purchasesPeriodCountError?: string | null
  users: ManagedAccount[] | null
  stores: ManagedAccount[] | null
  accountsError: string | null
}

function getDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function countByDay<T>(
  records: T[] | null,
  getDate: (record: T) => Date | undefined,
): number[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const counts = Array.from({ length: DAY_COUNT }, () => 0)
  const validDates = Array.from({ length: DAY_COUNT }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (DAY_COUNT - 1 - index))
    return getDayKey(date)
  })
  const countsByDay = new Map(validDates.map((key, index) => [key, index]))

  records?.forEach((record) => {
    const date = getDate(record)
    if (!date || Number.isNaN(date.getTime())) return
    const index = countsByDay.get(getDayKey(date))
    if (index !== undefined) counts[index] += 1
  })
  return counts
}

export default function AdminEstadistica({
  reservations,
  reservationsError,
  offersCreatedCount = null,
  offersCreatedCountError = null,
  purchasesPeriodCount = null,
  purchasesPeriodCountError = null,
  users,
  stores,
  accountsError,
}: AdminEstadisticaProps) {
  const reservationCounts = countByDay(reservations, (record) => record.fecha_reserva)
  const userCounts = countByDay(users, (record) => record.createdAt ?? undefined)
  const storeCounts = countByDay(stores, (record) => record.createdAt ?? undefined)

  const cards = [
    {
      label: 'Reservas',
      count: reservationCounts.reduce((sum, count) => sum + count, 0),
      isLoading: reservations === null,
      error: reservationsError,
    },
    {
      label: 'Ofertas',
      count: offersCreatedCount,
      isLoading: offersCreatedCount === null && offersCreatedCountError === null,
      error: offersCreatedCountError,
    },
    {
      label: 'Compras',
      count: purchasesPeriodCount,
      isLoading: purchasesPeriodCount === null && purchasesPeriodCountError === null,
      error: purchasesPeriodCountError,
    },
  ]

  return (
    <section className="admin-recent-statistics" aria-label="Estadísticas de los últimos 7 días">
      <div className="admin-recent-statistics-grid">
        {cards.map((card) => (
          <article className="admin-recent-stat-card" key={card.label}>
            <h3>{card.label}</h3>
            {card.error ? (
              <p className="admin-recent-stat-error" role="alert">{card.error}</p>
            ) : card.isLoading ? (
              <p className="admin-recent-stat-loading" role="status">
                Cargando {card.label.toLowerCase()}…
              </p>
            ) : (
              <div className="admin-recent-stat-metric">
                <strong>{card.count}</strong>
                <span>últimos 7 días</span>
              </div>
            )}
          </article>
        ))}
        <article className="admin-recent-stat-card">
          <h3>Registros</h3>
          {accountsError ? (
            <p className="admin-recent-stat-error" role="alert">{accountsError}</p>
          ) : users === null || stores === null ? (
            <p className="admin-recent-stat-loading" role="status">Cargando cuentas…</p>
          ) : (
            <div className="admin-recent-stat-metric admin-recent-stat-metric-registers">
              <span className="admin-recent-stat-group">
                <strong>{storeCounts.reduce((sum, count) => sum + count, 0)}</strong>
                <span>comercios</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="admin-recent-stat-group">
                <strong>{userCounts.reduce((sum, count) => sum + count, 0)}</strong>
                <span>consumidores</span>
              </span>
              <span>7 días</span>
            </div>
          )}
        </article>
      </div>
    </section>
  )
}
