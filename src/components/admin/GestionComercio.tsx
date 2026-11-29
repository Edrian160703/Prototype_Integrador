import { useEffect, useMemo, useState } from "react";
import useAdminAccounts from "../../hooks/useAdminAccounts";
import type { ManagedAccount } from "../../ports/accountRepository";
import {
  ALL_GESTION_STATUSES,
  filterGestionRows,
  type GestionFilters,
} from "../../utils/adminGestionFilters";
import ConfirmDialog from "./ConfirmDialog";
import BaseGestionTable, { type GestionTableColumn } from "./BaseGestionTable";
import GestionDetailPanel from "./GestionDetailPanel";

export default function GestionComercio({
  searchQuery,
  statusFilter,
}: GestionFilters) {
  const { stores, handleStoreStatusChange, loadError } = useAdminAccounts();
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    action: "suspend" | "reactivate";
  } | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const [snapshot, setSnapshot] = useState<ManagedAccount[] | null>(null);

  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);

  useEffect(() => {
    setSnapshot(stores);
  }, [stores]);

  const visibleStores = useMemo(
    () =>
      filterGestionRows(
        snapshot,
        { searchQuery, statusFilter },
        (store) =>
          [store.id, store.displayName, store.email, store.ruc, store.address]
            .filter(Boolean)
            .join(" "),
        (store) => store.status,
      ),
    [snapshot, searchQuery, statusFilter],
  );
  const selectedStore = visibleStores?.find(
    (store) => store.id === selectedRowId,
  );

  const storeColumns: GestionTableColumn<ManagedAccount>[] = [
    {
      header: "ID",
      cell: (store) => `${store.id.slice(0, 9)}…`,
      cellClassName: "static-cell",
    },
    { header: "RUC", cell: (store) => store.ruc, cellClassName: "static-cell" },
    {
      header: "Dirección",
      cell: (store) => store.address,
      cellClassName: "static-cell",
    },
    {
      header: "Nombre de comercio",
      cell: (store) => store.displayName,
      cellClassName: "static-cell",
    },
    {
      header: "Estado",
      cell: (store) => (
        <div
          title={store.status.charAt(0).toUpperCase() + store.status.slice(1)}
          className={`cell-status cell-status-${store.status}`}
        />
      ),
      cellClassName: "static-cell",
    },
    {
      header: "Acciones",
      headerClassName: "centered-cell",
      cell: (store) => (
        <button
          type="button"
          className={`gestion-table-button ${store.status === "suspendida" ? "gestion-table-button-success" : "gestion-table-button-dangerous"}`}
          onClick={() =>
            setPendingAction({
              id: store.id,
              action: store.status === "suspendida" ? "reactivate" : "suspend",
            })
          }
        >
          {store.status === "suspendida" ? "Reactivar" : "Suspender"}
        </button>
      ),
      cellClassName: "static-cell actions-cell",
    },
  ];

  async function confirmStoreStatusChange() {
    if (!pendingAction) return;

    setStatusUpdating(true);
    try {
      const nextStatus =
        pendingAction.action === "suspend" ? "suspendida" : "activa";
      await handleStoreStatusChange(pendingAction.id, nextStatus);
      setSnapshot(
        (current) =>
          current?.map((store) =>
            store.id === pendingAction.id
              ? { ...store, status: nextStatus }
              : store,
          ) ?? null,
      );
    } finally {
      setPendingAction(null);
      setStatusUpdating(false);
    }
  }

  if (loadError) {
    return (
      <p className="error" role="alert">
        {loadError}
      </p>
    );
  }

  return (
    <>
      <BaseGestionTable
        columns={storeColumns}
        rows={visibleStores}
        rowKey={(store) => store.id}
        selectedRowKey={selectedRowId ?? undefined}
        loadingMessage="…"
        emptyMessage={
          searchQuery.trim() || statusFilter !== ALL_GESTION_STATUSES
            ? "No hay comercios que coincidan con los filtros."
            : "No hay comercios registrados."
        }
        onRowClick={(row) => setSelectedRowId(row.id)}
      />

      {selectedStore && (
        <GestionDetailPanel
          title="Información del comercio"
          onClose={() => setSelectedRowId(null)}
          fields={[
            { label: "ID", value: selectedRowId },
            { label: "Nombre", value: selectedStore.displayName },
            { label: "RUC", value: selectedStore.ruc },
            { label: "Correo", value: selectedStore.email },
            { label: "Dirección", value: selectedStore.address },
            { label: "Estado", value: selectedStore.status },
            {
              label: "Fecha de creación",
              value: selectedStore.createdAt?.toLocaleString("es-PE"),
            },
            {
              label: "Última actividad",
              value: selectedStore.lastActiveAt.toLocaleString("es-PE"),
            },
          ]}
        />
      )}

      {pendingAction && (
        <ConfirmDialog
          title={
            pendingAction.action === "suspend"
              ? "Suspender comercio"
              : "Reactivar comercio"
          }
          message={
            pendingAction.action === "suspend"
              ? "¿Deseas suspender a este comercio?"
              : "¿Deseas reactivar a este comercio?"
          }
          confirmLabel={
            pendingAction.action === "suspend" ? "Suspender" : "Reactivar"
          }
          variant={pendingAction.action === "suspend" ? "danger" : "primary"}
          loading={statusUpdating}
          onCancel={() => setPendingAction(null)}
          onConfirm={confirmStoreStatusChange}
        />
      )}
    </>
  );
}
