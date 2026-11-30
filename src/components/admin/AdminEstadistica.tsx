import useAdminAccounts from '../../hooks/useAdminAccounts'
import useAdminOffers from '../../hooks/useAdminOffers'
import useAdminPurchases from '../../hooks/useAdminPurchases'
import useAdminReservations from '../../hooks/useAdminReservations'
import AdminBarChart, { type DailyChartValue } from './AdminBarChart'

const DAY_COUNT = 7

function getDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function countByDay<T>(
  records: T[] | null,
  getDate: (record: T) => Date | undefined,
): DailyChartValue[] {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const days = Array.from({ length: DAY_COUNT }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (DAY_COUNT - 1 - index))
    return { date, count: 0 }
  })
  const countsByDay = new Map(days.map((day) => [getDayKey(day.date), day]))

  records?.forEach((record) => {
    const date = getDate(record)
    if (!date || Number.isNaN(date.getTime())) return
    const day = countsByDay.get(getDayKey(date))
    if (day) day.count += 1
  })

  return days
}

function sumCounts(days: DailyChartValue[]): number {
  return days.reduce((sum, day) => sum + day.count, 0)
}

export default function AdminEstadistica() {
  const { reservations, loadError: reservationsError } = useAdminReservations()
  const { offers, loadError: offersError } = useAdminOffers()
  const { purchases, loadError: purchasesError } = useAdminPurchases()
  const {
    users,
    stores,
    loadError: accountsError,
  } = useAdminAccounts()

  const reservationDays = countByDay(reservations, (reservation) => reservation.fecha_reserva)
  const offerDays = countByDay(offers, (offer) => offer.data.createdAt)
  const purchaseDays = countByDay(purchases, (purchase) => purchase.fecha_compra)
  const userDays = countByDay(users, (user) => user.createdAt)
  const storeDays = countByDay(stores, (store) => store.createdAt)
  const usersTotal = sumCounts(userDays)
  const storesTotal = sumCounts(storeDays)
  const accountsLoading = users === null || stores === null

  return (
    <section className="admin-statistics">
      <h1 className="admin-title">Estadísticas</h1>
      <div className="admin-statistics-charts">
        <AdminBarChart
          title="Reservas en los últimos 7 días"
          description="Reservas por día"
          days={reservationDays}
          total={sumCounts(reservationDays)}
          isLoading={reservations === null}
          error={reservationsError}
        />
        <AdminBarChart
          title="Ofertas creadas en los últimos 7 días"
          description="Ofertas creadas por día"
          days={offerDays}
          total={sumCounts(offerDays)}
          isLoading={offers === null}
          error={offersError}
        />
        <AdminBarChart
          title="Compras en los últimos 7 días"
          description="Compras por día"
          days={purchaseDays}
          total={sumCounts(purchaseDays)}
          isLoading={purchases === null}
          error={purchasesError}
        />
      </div>

      <article className="admin-accounts-stat-card">
        <header className="admin-bar-chart-header">
          <div>
            <h2>Registros de los últimos 7 días</h2>
            <p>Comercios y consumidores registrados</p>
          </div>
        </header>

        {accountsError ? (
          <p className="admin-statistics-message" role="alert">{accountsError}</p>
        ) : accountsLoading ? (
          <p className="admin-statistics-message" role="status">Cargando cuentas…</p>
        ) : (
          <div className="admin-account-counts">
            <div
              className="admin-account-count admin-account-count-stores"
              role="group"
              aria-label={`Comercios registrados: ${storesTotal}`}
            >
              <span className="admin-account-count-value">{storesTotal}</span>
              <span>Comercios registrados</span>
            </div>
            <div
              className="admin-account-count admin-account-count-users"
              role="group"
              aria-label={`Consumidores registrados: ${usersTotal}`}
            >
              <span className="admin-account-count-value">{usersTotal}</span>
              <span>Consumidores registrados</span>
            </div>
          </div>
        )}
      </article>
    </section>
  )
}
