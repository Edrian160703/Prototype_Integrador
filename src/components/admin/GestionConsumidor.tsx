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

export default function GestionConsumidor({
  searchQuery,
  statusFilter,
}: GestionFilters) {
  const { users, handleUserStatusChange, loadError } = useAdminAccounts();
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    action: "suspend" | "reactivate";
  } | null>(null);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const [snapshot, setSnapshot] = useState<ManagedAccount[] | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  useEffect(() => {
    setSnapshot(users);
  }, [users]);

  const visibleUsers = useMemo(
    () =>
      filterGestionRows(
        snapshot,
        { searchQuery, statusFilter },
        (user) =>
          [user.id, user.displayName, user.email, user.dni, user.phone]
            .filter(Boolean)
            .join(" "),
        (user) => user.status,
      ),
    [snapshot, searchQuery, statusFilter],
  );
  const selectedUser = visibleUsers?.find(
    (user) => user.id === selectedUserId,
  );

  const userColumns: GestionTableColumn<ManagedAccount>[] = [
    {
      header: "ID",
      cell: (user) => `${user.id.slice(0, 9)}…`,
      cellClassName: "static-cell",
    },
    {
      header: "Correo",
      cell: (user) => user.email,
      cellClassName: "static-cell",
    },
    { header: "DNI", cell: (user) => user.dni, cellClassName: "static-cell" },
    {
      header: "Teléfono",
      cell: (user) => user.phone,
      cellClassName: "static-cell",
    },
    {
      header: "Nombre",
      cell: (user) => user.displayName,
      cellClassName: "static-cell",
    },
    {
      header: "Estado",
      cell: (user) => (
        <div
          title={user.status.charAt(0).toUpperCase() + user.status.slice(1)}
          className={`cell-status cell-status-${user.status}`}
        />
      ),
      cellClassName: "static-cell",
    },
    {
      header: "Acciones",
      headerClassName: "centered-cell",
      cell: (user) => (
        <button
          type="button"
          className={`gestion-table-button ${user.status === "suspendida" ? "gestion-table-button-success" : "gestion-table-button-dangerous"}`}
          onClick={() =>
            setPendingAction({
              id: user.id,
              action: user.status === "suspendida" ? "reactivate" : "suspend",
            })
          }
        >
          {user.status === "suspendida" ? "Reactivar" : "Suspender"}
        </button>
      ),
      cellClassName: "static-cell actions-cell",
    },
  ];

  async function confirmUserStatusChange() {
    if (!pendingAction) return;

    setStatusUpdating(true);
    try {
      const nextStatus =
        pendingAction.action === "suspend" ? "suspendida" : "activa";
      await handleUserStatusChange(pendingAction.id, nextStatus);
      setSnapshot(
        (current) =>
          current?.map((user) =>
            user.id === pendingAction.id
              ? { ...user, status: nextStatus }
              : user,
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
        columns={userColumns}
        rows={visibleUsers}
        rowKey={(user) => user.id}
        selectedRowKey={selectedUserId ?? undefined}
        loadingMessage="…"
        emptyMessage={
          searchQuery.trim() || statusFilter !== ALL_GESTION_STATUSES
            ? "No hay consumidores que coincidan con los filtros."
            : "No hay consumidores registrados."
        }
        onRowClick={(user) => setSelectedUserId(user.id)}
      />

      {selectedUser && (
        <GestionDetailPanel
          title="Información del consumidor"
          onClose={() => setSelectedUserId(null)}
          fields={[
            { label: "ID", value: selectedUserId },
            { label: "Nombre", value: selectedUser.displayName },
            { label: "Correo", value: selectedUser.email },
            { label: "DNI", value: selectedUser.dni },
            { label: "Teléfono", value: selectedUser.phone },
            { label: "Estado", value: selectedUser.status },
            {
              label: "Fecha de creación",
              value: selectedUser.createdAt?.toLocaleString("es-PE"),
            },
            {
              label: "Última actividad",
              value: selectedUser.lastActiveAt.toLocaleString("es-PE"),
            },
          ]}
        />
      )}

      {pendingAction && (
        <ConfirmDialog
          title={
            pendingAction.action === "suspend"
              ? "Suspender consumidor"
              : "Reactivar consumidor"
          }
          message={
            pendingAction.action === "suspend"
              ? "¿Deseas suspender a este consumidor? El estado del usuario pasará a suspendida."
              : "¿Deseas reactivar a este consumidor? El estado volverá a activa."
          }
          confirmLabel={
            pendingAction.action === "suspend" ? "Suspender" : "Reactivar"
          }
          variant={pendingAction.action === "suspend" ? "danger" : "primary"}
          loading={statusUpdating}
          onCancel={() => setPendingAction(null)}
          onConfirm={confirmUserStatusChange}
        />
      )}
    </>
  );
}
