import type { ManagedAccount } from '../../ports/accountRepository'
import type { ReservaDocument } from '../../types/reserva'
import { countRecordsByDay, getRecentActivityDays } from '../../utils/adminActivity'

interface AdminAnalyticsProps {
  users: ManagedAccount[] | null
  stores: ManagedAccount[] | null
  reservations: ReservaDocument[] | null
  accountsError: string | null
  reservationsError: string | null
}

const CHART = {
  width: 840,
  height: 300,
  left: 48,
  right: 16,
  top: 24,
  plotHeight: 218,
}

export default function AdminAnalytics({
  users,
  stores,
  reservations,
  accountsError,
  reservationsError,
}: AdminAnalyticsProps) {
  const errors = [accountsError, reservationsError].filter(
    (error): error is string => error !== null,
  )

  if (errors.length > 0) {
    return (
      <section className="admin-analytics">
        <header className="admin-analytics-header">
          <h2>Actividad de la plataforma</h2>
          <p>Registros y reservas de los últimos siete días.</p>
        </header>
        {errors.map((error) => <p className="admin-error-banner" role="alert" key={error}>{error}</p>)}
      </section>
    )
  }

  if (users === null || stores === null || reservations === null) {
    return <p className="admin-loading" role="status">Cargando estadísticas…</p>
  }

  const days = getRecentActivityDays()
  const series = [
    {
      key: 'reservations',
      label: 'Reservas',
      counts: countRecordsByDay(reservations, (record) => record.fecha_reserva, days),
    },
    {
      key: 'consumers',
      label: 'Consumidores nuevos',
      counts: countRecordsByDay(users, (record) => record.createdAt, days),
    },
    {
      key: 'stores',
      label: 'Comercios nuevos',
      counts: countRecordsByDay(stores, (record) => record.createdAt, days),
    },
  ]
  const totals = series.map((item) => item.counts.reduce((sum, count) => sum + count, 0))
  const peak = Math.max(0, ...series.flatMap((item) => item.counts))
  const axisMaximum = Math.max(3, Math.ceil(peak / 3) * 3)
  const plotWidth = CHART.width - CHART.left - CHART.right
  const plotBottom = CHART.top + CHART.plotHeight
  const groupWidth = plotWidth / days.length
  const barWidth = 18
  const barGap = 5
  const groupBarsWidth = series.length * barWidth + (series.length - 1) * barGap

  return (
    <section className="admin-analytics" aria-labelledby="admin-analytics-title">
      <header className="admin-analytics-header">
        <div>
          <h2 id="admin-analytics-title">Actividad de la plataforma</h2>
          <p>Registros y reservas por día durante los últimos siete días.</p>
        </div>
      </header>

      <div className="admin-analytics-summary">
        {series.map((item, index) => (
          <article className="admin-analytics-summary-card" key={item.key}>
            <span className={`admin-analytics-dot admin-analytics-dot-${item.key}`} aria-hidden="true" />
            <span>{item.label}</span>
            <strong>{totals[index].toLocaleString('es-PE')}</strong>
          </article>
        ))}
      </div>

      <section className="admin-analytics-chart-card" aria-label="Actividad diaria">
        <div className="admin-analytics-legend" aria-label="Series del gráfico">
          {series.map((item) => (
            <span className="admin-analytics-legend-item" key={item.key}>
              <span className={`admin-analytics-dot admin-analytics-dot-${item.key}`} aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>

        <div className="admin-analytics-chart-scroll">
          <svg
            className="admin-analytics-chart"
            viewBox={`0 0 ${CHART.width} ${CHART.height}`}
            role="img"
            aria-label="Gráfico de barras con reservas y nuevos registros de los últimos siete días"
          >
            <title>Actividad diaria de FoodBack</title>
            {Array.from({ length: 4 }, (_, index) => {
              const value = axisMaximum * (1 - index / 3)
              const y = CHART.top + (CHART.plotHeight * index) / 3
              return (
                <g key={index}>
                  <line
                    className="admin-analytics-gridline"
                    x1={CHART.left}
                    y1={y}
                    x2={CHART.width - CHART.right}
                    y2={y}
                  />
                  <text
                    className="admin-analytics-axis-label"
                    x={CHART.left - 10}
                    y={y + 4}
                    textAnchor="end"
                  >
                    {value}
                  </text>
                </g>
              )
            })}
            {days.map((day, dayIndex) => {
              const x = CHART.left + dayIndex * groupWidth
              return (
                <g key={day.toISOString()}>
                  {series.map((item, seriesIndex) => {
                    const count = item.counts[dayIndex]
                    const barHeight = (count / axisMaximum) * CHART.plotHeight
                    const barX = x + (groupWidth - groupBarsWidth) / 2 + seriesIndex * (barWidth + barGap)
                    return (
                      <rect
                        className={`admin-analytics-bar admin-analytics-bar-${item.key}`}
                        key={item.key}
                        x={barX}
                        y={plotBottom - barHeight}
                        width={barWidth}
                        height={barHeight}
                        rx="4"
                      >
                        <title>{`${item.label}: ${count}`}</title>
                      </rect>
                    )
                  })}
                  <text
                    className="admin-analytics-axis-label"
                    x={x + groupWidth / 2}
                    y={plotBottom + 24}
                    textAnchor="middle"
                  >
                    {day.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }).replace('.', '')}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      </section>
    </section>
  )
}
