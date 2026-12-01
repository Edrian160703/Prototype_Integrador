import { useEffect, useMemo, useRef, useState } from "react";
import ConfirmDialog from "./ConfirmDialog";
import CreationDateFilter from "./CreationDateFilter";
import { formatCurrency, formatRelative } from "../../utils/adminFormatters";
import type { ProductoEstado } from "../../types/producto";
import type { ProductExpirationEvidence, ProductoAdminItem } from "../../types/productoAdmin";
import {
  countAdminStatuses,
  filterAdminItems,
  paginateAdminItems,
} from "../../utils/adminPanelData";
import {
  matchesCreationDateRange,
  type CreationDateRange,
} from "../../utils/adminDateFilter";
import Icon from "../Icon";

type ProductStatus = ProductoEstado;

const STATUSES: ProductStatus[] = ["activo", "pausado", "agotado"];
const STATUS_LABELS: Record<ProductStatus, string> = {
  activo: "Activo",
  pausado: "Pausado",
  agotado: "Agotado",
};

const STATUS_CLASS: Record<ProductStatus, string> = {
  activo: "status-activa",
  pausado: "status-pendiente",
  agotado: "status-suspendida",
};

const PAGE_SIZE = 8;

type PendingAction = {
  product: ProductoAdminItem;
  action: "activar" | "pausar" | "archivar";
};

type EvidenceDialogState =
  | { productName: string; status: "loading" | "missing" | "error" }
  | { productName: string; status: "loaded"; imageUrl: string; expirationDate: string };

interface ProductsPanelProps {
  initialProducts: ProductoAdminItem[];
  onStatusChange: (id: string, status: ProductStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onProductsChange?: (products: ProductoAdminItem[]) => void;
  onLoadExpirationEvidence?: (id: string) => Promise<ProductExpirationEvidence | null>;
}

export default function ProductsPanel({
  initialProducts,
  onStatusChange,
  onDelete,
  onProductsChange,
  onLoadExpirationEvidence,
}: ProductsPanelProps) {
  const [products, setProducts] = useState<ProductoAdminItem[]>(initialProducts);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"todos" | ProductStatus>(
    "todos",
  );
  const [storeFilter, setStoreFilter] = useState("todos");
  const [creationDateRange, setCreationDateRange] =
    useState<CreationDateRange>("todos");
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [evidenceDialog, setEvidenceDialog] = useState<EvidenceDialogState | null>(null);
  const evidenceRequestId = useRef(0);

  useEffect(() => {
    const imageUrl = evidenceDialog?.status === "loaded" ? evidenceDialog.imageUrl : null;
    return () => {
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [evidenceDialog]);

  const stores = useMemo(
    () => Array.from(new Set(products.map((p) => p.storeName))).sort(),
    [products],
  );

  const filtered = useMemo(
    () =>
      filterAdminItems(
        products,
        query,
        (product) => [product.name, product.storeName],
        (product) =>
          (statusFilter === "todos" || product.status === statusFilter) &&
          (storeFilter === "todos" || product.storeName === storeFilter) &&
          matchesCreationDateRange(product.createdAt, creationDateRange),
      ),
    [products, query, statusFilter, storeFilter, creationDateRange],
  );
  const { pageItems, currentPage, totalPages } = paginateAdminItems(
    filtered,
    page,
    PAGE_SIZE,
  );

  const counts = useMemo(
    () => countAdminStatuses(products, STATUSES, (product) => product.status),
    [products],
  );

  function updateFilter<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
      setActionError(null);
    };
  }

  async function applyAction() {
    if (!pending) return;
    setLoading(true);
    setActionError(null);
    try {
      let updatedProducts: ProductoAdminItem[];
      if (pending.action === "archivar") {
        await onDelete(pending.product.id);
        updatedProducts = products.filter((p) => p.id !== pending.product.id);
      } else {
        const newStatus: ProductStatus =
          pending.action === "pausar" ? "pausado" : "activo";
        await onStatusChange(pending.product.id, newStatus);
        updatedProducts = products.map((p) =>
            p.id === pending.product.id ? { ...p, status: newStatus } : p,
        );
      }
      setProducts(updatedProducts);
      onProductsChange?.(updatedProducts);
      setPending(null);
    } catch (error) {
      console.error("No se pudo completar la acción administrativa sobre el producto.", error);
      setActionError("No se pudo completar la acción. Verifica tus permisos e inténtalo de nuevo.");
      setPending(null);
    } finally {
      setLoading(false);
    }
  }

  async function showExpirationEvidence(product: ProductoAdminItem) {
    if (!onLoadExpirationEvidence) return;
    const requestId = ++evidenceRequestId.current;
    setEvidenceDialog({ productName: product.name, status: "loading" });

    try {
      const evidence = await onLoadExpirationEvidence(product.id);
      if (requestId !== evidenceRequestId.current) return;
      if (!evidence) {
        setEvidenceDialog({ productName: product.name, status: "missing" });
        return;
      }

      setEvidenceDialog({
        productName: product.name,
        status: "loaded",
        imageUrl: URL.createObjectURL(evidence.image),
        expirationDate: evidence.expirationDate,
      });
    } catch (error) {
      console.error("No se pudo cargar la evidencia privada de vencimiento del producto.", error);
      if (requestId === evidenceRequestId.current) {
        setEvidenceDialog({ productName: product.name, status: "error" });
      }
    }
  }

  function closeEvidenceDialog() {
    evidenceRequestId.current += 1;
    setEvidenceDialog(null);
  }

  return (
    <div className="admin-panel-wrap">
      <div className="admin-stats">
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true">
            <Icon name="package" />
          </span>
          <div>
            <p className="stat-value">{products.length}</p>
            <p className="stat-label">Total de productos</p>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true">
            <Icon name="checkCircle" />
          </span>
          <div>
            <p className="stat-value">{counts.get("activo")}</p>
            <p className="stat-label">Activos</p>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true">
            <Icon name="clock" />
          </span>
          <div>
            <p className="stat-value">{counts.get("pausado")}</p>
            <p className="stat-label">Pausados</p>
          </div>
        </div>
        <div className="stat-card">
          <span className="stat-icon" aria-hidden="true">
            <Icon name="circleX" />
          </span>
          <div>
            <p className="stat-value">{counts.get("agotado")}</p>
            <p className="stat-label">Agotados</p>
          </div>
        </div>
      </div>

      <div className="admin-panel">
        <div className="admin-toolbar">
          <div className="search-field" role="search">
            <span aria-hidden="true"><Icon name="search" /></span>
            <input
              type="search"
              aria-label="Buscar productos por nombre o comercio"
              value={query}
              onChange={(e) => updateFilter(setQuery)(e.target.value)}
              placeholder="Buscar producto o comercio"
            />
          </div>
          <div className="toolbar-filters">
            <CreationDateFilter
              value={creationDateRange}
              onChange={(value) => updateFilter(setCreationDateRange)(value)}
            />
            <select
              aria-label="Filtrar productos por comercio"
              value={storeFilter}
              onChange={(e) => updateFilter(setStoreFilter)(e.target.value)}
            >
              <option value="todos">Todos los comercios</option>
              {stores.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              aria-label="Filtrar productos por estado"
              value={statusFilter}
              onChange={(e) =>
                updateFilter(setStatusFilter)(
                  e.target.value as "todos" | ProductStatus,
                )
              }
            >
              <option value="todos">Todos los estados</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {actionError && (
          <div className="admin-error-banner" role="alert">
            {actionError}
          </div>
        )}

        <div className="table-wrap">
          <table className="accounts-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Comercio</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
                <th className="col-actions">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((p) => (
                <tr key={p.id}>
                  <td>
                    <p className="account-name">{p.name}</p>
                    <p className="account-email">
                      {p.category} · creado {formatRelative(p.createdAt)}
                    </p>
                  </td>
                  <td>{p.storeName}</td>
                  <td>{formatCurrency(p.price)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <span className={`status-badge ${STATUS_CLASS[p.status]}`}>
                      {STATUS_LABELS[p.status]}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        title="Ver evidencia de vencimiento"
                        aria-label={`Ver vencimiento de ${p.name}`}
                        disabled={!onLoadExpirationEvidence || evidenceDialog?.status === "loading"}
                        onClick={() => void showExpirationEvidence(p)}
                      >
                        <Icon name="calendar" />
                      </button>
                      {p.status !== "activo" && (
                        <button
                          type="button"
                          className="icon-btn icon-btn-success"
                          title="Activar producto"
                          onClick={() =>
                            setPending({ product: p, action: "activar" })
                          }
                        >
                          <Icon name="check" />
                        </button>
                      )}
                      {p.status !== "pausado" && (
                        <button
                          type="button"
                          className="icon-btn icon-btn-warning"
                          title="Pausar producto"
                          onClick={() =>
                            setPending({ product: p, action: "pausar" })
                          }
                        >
                          <Icon name="pause" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        title="Archivar producto"
                        aria-label="Archivar producto"
                        onClick={() =>
                          setPending({ product: p, action: "archivar" })
                        }
                      >
                        <Icon name="archive" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {pageItems.length === 0 && (
                <tr>
                  <td colSpan={6} className="table-empty">
                    No hay productos que coincidan con los filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-pagination">
          <p>
            Mostrando {pageItems.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–
            {(currentPage - 1) * PAGE_SIZE + pageItems.length} de {filtered.length}
          </p>
          <div className="pagination-controls">
            <button
              type="button"
              onClick={() => setPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              <Icon name="chevronLeft" />
            </button>
            <button
              type="button"
              onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
            >
              <Icon name="chevronRight" />
            </button>
          </div>
        </div>
      </div>

      {pending && (
        <ConfirmDialog
          title={
            pending.action === "pausar"
              ? "Pausar producto"
              : pending.action === "activar"
                ? "Activar producto"
                : "Archivar producto"
          }
          message={
            pending.action === "pausar"
              ? `${pending.product.name} dejará de mostrarse a los usuarios hasta que lo reactives.`
              : pending.action === "activar"
                ? `${pending.product.name} volverá a estar visible para los usuarios.`
                : `${pending.product.name} dejará de estar disponible para los usuarios, pero su registro se conservará en el historial.`
          }
          confirmLabel="Confirmar"
          variant={pending.action === "archivar" ? "danger" : "primary"}
          loading={loading}
          onCancel={() => setPending(null)}
          onConfirm={applyAction}
        />
      )}
      {evidenceDialog && (
        <div
          className="admin-product-evidence-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-product-evidence-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeEvidenceDialog();
          }}
        >
          <section className="admin-product-evidence-dialog">
            <header>
              <div>
                <p className="admin-account-detail-kicker">Evidencia privada</p>
                <h2 id="admin-product-evidence-title">{evidenceDialog.productName}</h2>
              </div>
              <button
                type="button"
                className="admin-account-detail-close"
                aria-label="Cerrar evidencia"
                onClick={closeEvidenceDialog}
              >
                ×
              </button>
            </header>
            {evidenceDialog.status === "loading" && <p role="status">Cargando evidencia…</p>}
            {evidenceDialog.status === "missing" && (
              <p className="admin-account-detail-empty">No hay evidencia de vencimiento registrada.</p>
            )}
            {evidenceDialog.status === "error" && (
              <p className="admin-error-banner" role="alert">
                No se pudo cargar la evidencia. Verifica los permisos y vuelve a intentarlo.
              </p>
            )}
            {evidenceDialog.status === "loaded" && (
              <div className="admin-product-evidence-content">
                <img src={evidenceDialog.imageUrl} alt={`Evidencia de vencimiento de ${evidenceDialog.productName}`} />
                <p>
                  <strong>Fecha de vencimiento reconocida por IA:</strong>{" "}
                  {evidenceDialog.expirationDate}
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
