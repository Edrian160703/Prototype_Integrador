import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminEstadistica from '../../src/components/admin/AdminEstadistica'

const mocks = vi.hoisted(() => ({
  reservations: null as null | Array<{ fecha_reserva: Date }>,
  reservationsError: null as string | null,
  offers: null as null | Array<{ data: { createdAt?: Date } }>,
  offersError: null as string | null,
  users: null as null | Array<{ createdAt?: Date }>,
  stores: null as null | Array<{ createdAt?: Date }>,
  accountsError: null as string | null,
}))

vi.mock('../../src/hooks/useAdminReservations', () => ({
  default: () => ({
    reservations: mocks.reservations,
    loadError: mocks.reservationsError,
  }),
}))

vi.mock('../../src/hooks/useAdminOffers', () => ({
  default: () => ({ offers: mocks.offers, loadError: mocks.offersError }),
}))

vi.mock('../../src/hooks/useAdminAccounts', () => ({
  default: () => ({
    users: mocks.users,
    stores: mocks.stores,
    loadError: mocks.accountsError,
  }),
}))

function relativeDate(daysFromToday: number): Date {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  date.setHours(12, 0, 0, 0)
  return date
}

afterEach(cleanup)

beforeEach(() => {
  mocks.reservations = []
  mocks.reservationsError = null
  mocks.offers = []
  mocks.offersError = null
  mocks.users = []
  mocks.stores = []
  mocks.accountsError = null
})

describe('AdminEstadistica', () => {
  it('charts recent reservations and offers and counts newly registered accounts', () => {
    mocks.reservations = [
      { fecha_reserva: relativeDate(0) },
      { fecha_reserva: relativeDate(0) },
      { fecha_reserva: relativeDate(-6) },
      { fecha_reserva: relativeDate(-7) },
      { fecha_reserva: relativeDate(1) },
    ]
    mocks.offers = [
      { data: { createdAt: relativeDate(0) } },
      { data: { createdAt: relativeDate(-6) } },
      { data: { createdAt: relativeDate(-7) } },
      { data: {} },
    ]
    mocks.users = [
      { createdAt: relativeDate(0) },
      { createdAt: relativeDate(-7) },
      {},
    ]
    mocks.stores = [
      { createdAt: relativeDate(-6) },
      { createdAt: relativeDate(-8) },
      {},
    ]

    render(<AdminEstadistica />)

    const reservationChart = screen.getByRole('img', {
      name: /Reservas por día en los últimos 7 días/,
    })
    expect(reservationChart.getAttribute('aria-label')).toContain('Total: 3.')

    const offerChart = screen.getByRole('img', {
      name: /Ofertas creadas por día en los últimos 7 días/,
    })
    expect(offerChart.getAttribute('aria-label')).toContain('Total: 2.')

    expect(screen.getByRole('group', { name: 'Comercios registrados: 1' })).toBeTruthy()
    expect(screen.getByRole('group', { name: 'Consumidores registrados: 1' })).toBeTruthy()
  })

  it('shows loading and errors for reservations, offers, and accounts', () => {
    mocks.reservations = null
    mocks.offers = null
    mocks.users = null
    mocks.stores = null
    const { rerender } = render(<AdminEstadistica />)

    expect(screen.getAllByRole('status')).toHaveLength(3)

    mocks.reservationsError = 'Error de reservas'
    mocks.offersError = 'Error de ofertas'
    mocks.accountsError = 'Error de cuentas'
    rerender(<AdminEstadistica />)

    expect(screen.getAllByRole('alert')).toHaveLength(3)
  })
})
