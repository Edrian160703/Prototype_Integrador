import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import AdminAnalytics from '../../src/components/admin/AdminAnalytics'

afterEach(cleanup)

describe('gráfico de estadísticas administrativas', () => {
  it('representa reservas y registros por cada día de la semana', () => {
    const today = new Date()
    today.setHours(12, 0, 0, 0)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    render(
      <AdminAnalytics
        users={[
          { id: 'user-1', role: 'consumer', displayName: 'Ada', email: 'ada@example.com', status: 'activa', createdAt: yesterday, lastActiveAt: today },
        ]}
        stores={[
          { id: 'store-1', role: 'store', displayName: 'Mercado', email: 'store@example.com', status: 'activa', createdAt: today, lastActiveAt: today },
        ]}
        reservations={[
          { id_reserva: 'reservation-1', id_usuario: 'user-1', email_usuario: 'ada@example.com', id_producto: 'offer-1', fecha_reserva: today, cantidad: 1, estado_reserva: 'pendiente' },
          { id_reserva: 'reservation-2', id_usuario: 'user-1', email_usuario: 'ada@example.com', id_producto: 'offer-2', fecha_reserva: today, cantidad: 1, estado_reserva: 'confirmada' },
        ]}
        accountsError={null}
        reservationsError={null}
      />,
    )

    const chart = screen.getByRole('img', {
      name: 'Gráfico de barras con reservas y nuevos registros de los últimos siete días',
    })
    expect(chart.querySelectorAll('rect')).toHaveLength(21)
    const barTitles = Array.from(chart.querySelectorAll('rect title'), (title) => title.textContent)
    expect(barTitles).toContain('Reservas: 2')
    expect(barTitles).toContain('Consumidores nuevos: 1')
    expect(barTitles).toContain('Comercios nuevos: 1')
  })

  it('no muestra un gráfico con datos incompletos', () => {
    render(
      <AdminAnalytics
        users={null}
        stores={null}
        reservations={[]}
        accountsError="No pudimos cargar las cuentas."
        reservationsError={null}
      />,
    )

    expect(screen.getByRole('alert').textContent).toContain('No pudimos cargar las cuentas.')
    expect(screen.queryByRole('img')).toBeNull()
  })
})
