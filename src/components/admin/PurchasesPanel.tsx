import type { CompraDocument } from '../../types/compra'
import { formatPEN } from '../../utils/currency'

interface PurchasesPanelProps {
  purchases: CompraDocument[] | null
  loadError: string | null
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore: () => void
}

export default function PurchasesPanel({
  purchases,
  loadError,
  hasMore,
  isLoadingMore,
  onLoadMore,
}: PurchasesPanelProps) {
  if (loadError && purchases === null) {
    return <p className="admin-error-banner" role="alert">{loadError}</p>
  }
  if (purchases === null) {
    return <p className="admin-loading" role="status">Cargando compras…</p>
  }

  return (
    <section className="admin-purchases-panel" aria-label="Compras registradas">
      {loadError && <p className="admin-error-banner" role="alert">{loadError}</p>}
      {purchases.length === 0 ? (
        <p className="admin-overview-empty">No hay compras registradas.</p>
      ) : (
        <div className="admin-purchases-list">
          {purchases.map((purchase) => (
            <article className="admin-purchase-card" key={purchase.id_compra}>
              <header>
                <strong>{purchase.nombre_cliente || purchase.email_usuario}</strong>
                <span>{purchase.estado_pago === 'PAGADO' ? 'Pagado' : 'Pendiente en tienda'}</span>
              </header>
              <p>{purchase.email_usuario}</p>
              <div>
                <span>{purchase.cantidad_items} artículos</span>
                <strong>{formatPEN(purchase.total)}</strong>
              </div>
              <time dateTime={purchase.fecha_compra.toISOString()}>
                {purchase.fecha_compra.toLocaleString('es-PE')}
              </time>
            </article>
          ))}
        </div>
      )}
      {hasMore && (
        <button
          type="button"
          className="admin-load-more"
          onClick={onLoadMore}
          disabled={isLoadingMore}
        >
          {isLoadingMore ? 'Cargando…' : 'Cargar más'}
        </button>
      )}
    </section>
  )
}
