export interface DailyChartValue {
  date: Date
  count: number
}

interface AdminBarChartProps {
  title: string
  description: string
  days: DailyChartValue[]
  total: number
  isLoading: boolean
  error: string | null
}

function getDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export default function AdminBarChart({
  title,
  description,
  days,
  total,
  isLoading,
  error,
}: AdminBarChartProps) {
  const maxCount = Math.max(1, ...days.map((day) => day.count))
  const chartDescription = days
    .map(
      ({ date, count }) =>
        `${date.toLocaleDateString('es', { weekday: 'long', day: 'numeric' })}: ${count}`,
    )
    .join('; ')

  return (
    <article className="admin-bar-chart-card">
      <header className="admin-bar-chart-header">
        <div>
          <h2>{title}</h2>
          <p>{isLoading ? 'Total: …' : `Total: ${total}`}</p>
        </div>
      </header>

      {error ? (
        <p className="admin-statistics-message" role="alert">{error}</p>
      ) : isLoading ? (
        <p className="admin-statistics-message" role="status">Cargando datos…</p>
      ) : total === 0 ? 
        null : null}

      <div
        className="admin-bar-chart"
        role="img"
        aria-label={`${description} en los últimos 7 días. ${chartDescription}. Total: ${total}.`}
      >
        {days.map(({ date, count }) => (
          <div className="admin-bar-chart-column" key={getDayKey(date)}>
            <span className="admin-bar-chart-value">{count}</span>
            <div className="admin-bar-chart-track" aria-hidden="true">
              <div
                className="admin-bar-chart-bar"
                style={{
                  height: `${count ? Math.max((count / maxCount) * 100, 1) : 0}%`,
                }}
              />
            </div>
            <span className="admin-bar-chart-label">
              {date.toLocaleDateString('es', { weekday: 'short', day: 'numeric' })}
            </span>
          </div>
        ))}
      </div>
    </article>
  )
}
