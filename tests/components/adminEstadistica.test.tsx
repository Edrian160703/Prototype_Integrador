import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AdminEstadistica from '../../src/components/admin/AdminEstadistica'
import PurchasesPanel from '../../src/components/admin/PurchasesPanel'
import type { CompraDocument } from '../../src/types/compra'

afterEach(cleanup)

function relativeDate(daysFromToday: number): Date {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  date.setHours(12, 0, 0, 0)
  return date
}

describe('estadísticas administrativas adaptadas', () => {
  it('calcula los últimos siete días y excluye fechas fuera de rango o inválidas', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-30T12:00:00'))

    render(
      <AdminEstadistica
        reservations={[
          { id_reserva: '1', id_usuario: 'u', email_usuario: 'u@x.com', id_producto: 'o', fecha_reserva: relativeDate(0), cantidad: 1, estado_reserva: 'pendiente' },
          { id_reserva: '2', id_usuario: 'u', email_usuario: 'u@x.com', id_producto: 'o', fecha_reserva: relativeDate(-6), cantidad: 1, estado_reserva: 'confirmada' },
          { id_reserva: '3', id_usuario: 'u', email_usuario: 'u@x.com', id_producto: 'o', fecha_reserva: relativeDate(-8), cantidad: 1, estado_reserva: 'confirmada' },
          { id_reserva: '4', id_usuario: 'u', email_usuario: 'u@x.com', id_producto: 'o', fecha_reserva: new Date('invalid'), cantidad: 1, estado_reserva: 'confirmada' },
        ]}
        reservationsError={null}
        offers={[
          { id: 'offer-1', data: { id_producto: 'p', id_comercio: 'c', id_categoria: 'c', nombre_producto: 'Pan', descripcion: '', precio_original: 5, precio_oferta: 3, cantidad_disponible: 2, horario_recojo: '', estado: 'disponible', fecha_limite: relativeDate(5), createdAt: relativeDate(-2), imagen_url: null }, comercio: null },
        ]}
        offersError={null}
        purchases={[
          { id_compra: 'purchase-1', id_usuario: 'u', email_usuario: 'u@x.com', nombre_cliente: 'Ada', metodo_pago: 'tienda', estado_pago: 'PAGADO', total: 10, cantidad_items: 1, ids_reservas: ['1'], items: [], fecha_compra: relativeDate(-1) },
        ]}
        purchasesError={null}
        offersCreatedCount={1}
        offersCreatedCountError={null}
        purchasesPeriodCount={1}
        purchasesPeriodCountError={null}
        users={[
          { id: 'user-1', role: 'consumer', displayName: 'Ada', email: 'u@x.com', status: 'activa', createdAt: relativeDate(-3), lastActiveAt: relativeDate(0) },
        ]}
        stores={[
          { id: 'store-1', role: 'store', displayName: 'Mercado', email: 'c@x.com', status: 'activa', createdAt: relativeDate(-7), lastActiveAt: relativeDate(0) },
        ]}
        accountsError={null}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Reservas' }).parentElement?.textContent).toContain('2')
    expect(screen.getByRole('heading', { name: 'Ofertas' }).parentElement?.textContent).toContain('1')
    expect(screen.getByRole('heading', { name: 'Compras' }).parentElement?.textContent).toContain('1')
    vi.useRealTimers()
  })

  it('separa el total estadístico de compras de los registros visibles', () => {
    render(
      <AdminEstadistica
        reservations={[]}
        reservationsError={null}
        offers={[]}
        offersError={null}
        offersCreatedCount={12}
        offersCreatedCountError={null}
        purchases={[]}
        purchasesError={null}
        purchasesPeriodCount={26}
        purchasesPeriodCountError={null}
        users={[]}
        stores={[]}
        accountsError={null}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Compras' }).parentElement?.textContent).toContain('26')
  })

  it('muestra carga y errores separados por consulta', () => {
    render(
      <AdminEstadistica
        reservations={null}
        reservationsError="Error reservas"
        offers={null}
        offersError={null}
        purchases={null}
        purchasesError="Error compras"
        offersCreatedCount={null}
        offersCreatedCountError={null}
        purchasesPeriodCount={null}
        purchasesPeriodCountError="Error compras"
        users={null}
        stores={null}
        accountsError="Error cuentas"
      />,
    )

    expect(screen.getAllByRole('alert')).toHaveLength(3)
    expect(screen.getByText('Error compras').className).toBe('admin-recent-stat-error')
  })
})

describe('consulta administrativa de compras', () => {
  const purchase: CompraDocument = {
    id_compra: 'COMPRA_Ada_1',
    id_usuario: 'u',
    email_usuario: 'ada@example.com',
    nombre_cliente: 'Ada Lovelace',
    metodo_pago: 'online',
    estado_pago: 'PAGADO',
    total: 25,
    cantidad_items: 2,
    ids_reservas: ['reservation-1'],
    items: [],
    fecha_compra: new Date('2026-11-30T12:00:00'),
  }

  it('muestra datos vacíos y permite cargar otra página', () => {
    const onLoadMore = vi.fn()
    const { rerender } = render(
      <PurchasesPanel purchases={[]} loadError={null} hasMore={false} isLoadingMore={false} onLoadMore={onLoadMore} />,
    )
    expect(screen.getByText('No hay compras registradas.')).toBeTruthy()

    rerender(
      <PurchasesPanel
        purchases={[purchase]}
        loadError={null}
        hasMore
        isLoadingMore={false}
        onLoadMore={onLoadMore}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }))
    expect(onLoadMore).toHaveBeenCalledOnce()
    expect(screen.getByText(/S\/\s?25\.00/)).toBeTruthy()
  })

  it('presenta errores y carga', () => {
    const { rerender } = render(
      <PurchasesPanel purchases={null} loadError={null} hasMore={false} isLoadingMore={false} onLoadMore={vi.fn()} />,
    )
    expect(screen.getByRole('status')).toBeTruthy()

    rerender(
      <PurchasesPanel purchases={null} loadError="Error compras" hasMore={false} isLoadingMore={false} onLoadMore={vi.fn()} />,
    )
    expect(screen.getByRole('alert')).toBeTruthy()
  })
})
