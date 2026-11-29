import { useEffect, useMemo, useState } from "react";
import useAdminAccounts from "../../hooks/useAdminAccounts";
import useAdminOffers from "../../hooks/useAdminOffers";
import useAdminReservations from "../../hooks/useAdminReservations";
import type { ManagedAccount } from "../../ports/accountRepository";
import type { OfertaConComercio } from "../../types/oferta";
import type { EstadoReserva, ReservaDocument } from "../../types/reserva";
import {
  ALL_GESTION_STATUSES,
  filterGestionRows,
  type GestionFilters,
} from "../../utils/adminGestionFilters";
import ConfirmDialog from "./ConfirmDialog";
import BaseGestionTable, { type GestionTableColumn } from "./BaseGestionTable";
import GestionDetailPanel from "./GestionDetailPanel";

type ReservationAction = {
  id: string;
  status: Extract<EstadoReserva, "confirmada" | "cancelada">;
};

export default function GestionReservas({
  searchQuery,
  statusFilter,
}: GestionFilters) {
  const {
    users,
    stores,
    loadError: accountsLoadError,
  } = useAdminAccounts();
  const { offers, loadError: offersLoadError } = useAdminOffers();
  const {
    reservations,
    handleReservationStatusChange,
    loadError: reservationsLoadError,
  } = useAdminReservations();
  const loadError = [
    accountsLoadError,
    offersLoadError,
    reservationsLoadError,
  ]
    .filter(Boolean)
    .join(" ");
  const [snapshot, setSnapshot] = useState<{
    users: ManagedAccount[] | null;
    stores: ManagedAccount[] | null;
    offers: OfertaConComercio[] | null;
    reservations: ReservaDocument[] | null;
  }>({
    users: null,
    stores: null,
    offers: null,
    reservations: null,
  });
  const [pendingAction, setPendingAction] = useState<ReservationAction | null>(
    null,
  );
  const [selectedReservationId, setSelectedReservationId] = useState<
    string | null
  >(null);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setSnapshot({ users, stores, offers, reservations });
  }, [users, stores, offers, reservations]);

  const reservationRows = useMemo(() => {
    if (
      snapshot.users === null ||
      snapshot.stores === null ||
      snapshot.offers === null ||
      snapshot.reservations === null
    ) {
      return null;
    }

    return snapshot.reservations.map((reservation) => {
      const offer = snapshot.offers?.find(
        (item) =>
          item.id === reservation.id_producto ||
          item.data.id_producto ===
            (reservation.id_producto_catalogo ?? reservation.id_producto),
      );
      const consumer = snapshot.users?.find(
        (item) => item.id === reservation.id_usuario,
      );
      const store = offer
        ? snapshot.stores?.find((item) => item.id === offer.data.id_comercio)
        : undefined;

      return { reservation, consumer, offer, store };
    });
  }, [snapshot]);

  const visibleReservationRows = useMemo(
    () =>
      filterGestionRows(
        reservationRows,
        { searchQuery, statusFilter },
        ({ reservation, consumer, offer, store }) =>
          [
            reservation.id_reserva,
            reservation.id_usuario,
            reservation.email_usuario,
            consumer?.displayName,
            consumer?.email,
            store?.displayName,
            offer?.data.nombre_producto,
          ]
            .filter(Boolean)
            .join(" "),
        ({ reservation }) => reservation.estado_reserva,
      ),
    [reservationRows, searchQuery, statusFilter],
  );
  const selectedReservationRow = visibleReservationRows?.find(
    ({ reservation }) => reservation.id_reserva === selectedReservationId,
  );

  type ReservationRow = NonNullable<typeof reservationRows>[number];
  const columns: GestionTableColumn<ReservationRow>[] = [
    {
      header: "Reserva",
      cell: ({ reservation }) => reservation.id_reserva.slice(-8),
    },
    {
      header: "Consumidor",
      cell: ({ reservation, consumer }) =>
        consumer
          ? `${consumer.displayName} (${consumer.email})`
          : reservation.email_usuario,
    },
    {
      header: "Comercio",
      cell: ({ store }) => store?.displayName ?? "Comercio no disponible",
    },
    {
      header: "Producto",
      cell: ({ offer }) =>
        offer?.data.nombre_producto ?? "Oferta no disponible",
    },
    {
      header: "Fecha",
      cell: ({ reservation }) =>
        reservation.fecha_reserva.toLocaleString("es-PE"),
    },
    {
      header: "Cantidad",
      cell: ({ reservation }) => reservation.cantidad,
    },
    {
      header: "Estado",
      cell: ({reservation}) => (
        <div
          title={reservation.estado_reserva.charAt(0).toUpperCase() + reservation.estado_reserva.slice(1)}
          className={`cell-status cell-status-${reservation.estado_reserva}`}
        />
      ),
      cellClassName: "static-cell",
    },
    {
      header: "Acciones",
      headerClassName: "centered-cell",
      cell: ({ reservation }) => (
        <>
          {reservation.estado_reserva === "pendiente" && (
            <button
              type="button"
              className="gestion-table-button gestion-table-button-success"
              onClick={() => {
                setActionError(null);
                setPendingAction({
                  id: reservation.id_reserva,
                  status: "confirmada",
                });
              }}
            >
              Confirmar
            </button>
          )}
          {reservation.estado_reserva !== "cancelada" &&
            reservation.estado_reserva !== "vencida" && (
              <button
                type="button"
                className="gestion-table-button gestion-table-button-dangerous"
                onClick={() => {
                  setActionError(null);
                  setPendingAction({
                    id: reservation.id_reserva,
                    status: "cancelada",
                  });
                }}
              >
                Cancelar
              </button>
            )}
        </>
      ),
      cellClassName: "actions-cell",
    },
  ];

  async function confirmReservationAction() {
    if (!pendingAction) return;

    setStatusUpdating(true);
    setActionError(null);
    try {
      await handleReservationStatusChange(
        pendingAction.id,
        pendingAction.status,
      );
      setSnapshot((current) => ({
        ...current,
        reservations:
          current.reservations?.map((reservation) =>
            reservation.id_reserva === pendingAction.id
              ? { ...reservation, estado_reserva: pendingAction.status }
              : reservation,
          ) ?? null,
      }));
      setPendingAction(null);
    } catch (error) {
      console.error("No se pudo actualizar el estado de la reserva.", error);
      setActionError("No pudimos actualizar la reserva. Inténtalo de nuevo.");
    } finally {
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
        columns={columns}
        rows={visibleReservationRows}
        rowKey={({ reservation }) => reservation.id_reserva}
        selectedRowKey={selectedReservationId ?? undefined}
        loadingMessage="Cargando reservas…"
        emptyMessage={
          searchQuery.trim() || statusFilter !== ALL_GESTION_STATUSES
            ? "No hay reservas que coincidan con los filtros."
            : "No hay reservas registradas."
        }
        onRowClick={({ reservation }) =>
          setSelectedReservationId(reservation.id_reserva)
        }
      />

      {selectedReservationRow && (
        <GestionDetailPanel
          title="Información de la reserva"
          onClose={() => setSelectedReservationId(null)}
          fields={[
            {
              label: "Código de reserva",
              value: selectedReservationRow.reservation.id_reserva,
            },
            {
              label: "Fecha de reserva",
              value: selectedReservationRow.reservation.fecha_reserva.toLocaleString("es-PE"),
            },
            {
              label: "Consumidor",
              value: selectedReservationRow.consumer?.displayName,
            },
            {
              label: "Correo del consumidor",
              value: selectedReservationRow.reservation.email_usuario,
            },
            {
              label: "ID del consumidor",
              value: selectedReservationRow.reservation.id_usuario,
            },
            {
              label: "Comercio",
              value: selectedReservationRow.store?.displayName,
            },
            {
              label: "Producto",
              value: selectedReservationRow.offer?.data.nombre_producto,
            },
            {
              label: "ID de oferta",
              value: selectedReservationRow.reservation.id_producto,
            },
            {
              label: "Cantidad",
              value: selectedReservationRow.reservation.cantidad,
            },
            {
              label: "Estado",
              value: selectedReservationRow.reservation.estado_reserva,
            },
          ]}
        />
      )}

      {pendingAction && (
        <ConfirmDialog
          title={
            pendingAction.status === "confirmada"
              ? "Confirmar reserva"
              : "Cancelar reserva"
          }
          message={
            pendingAction.status === "confirmada"
              ? "¿Deseas confirmar esta reserva?"
              : "¿Deseas cancelar esta reserva? Las unidades reservadas volverán al inventario."
          }
          confirmLabel={
            pendingAction.status === "confirmada" ? "Confirmar" : "Cancelar"
          }
          variant={pendingAction.status === "cancelada" ? "danger" : "primary"}
          loading={statusUpdating}
          onCancel={() => {
            setPendingAction(null);
            setActionError(null);
          }}
          onConfirm={confirmReservationAction}
        />
      )}
      {actionError && <p className="error">{actionError}</p>}
    </>
  );
}
