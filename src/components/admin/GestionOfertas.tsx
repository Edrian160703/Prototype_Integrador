import { useMemo, useState } from "react";
import useAdminOffers from "../../hooks/useAdminOffers";
import BaseGestionTable, { type GestionTableColumn } from "./BaseGestionTable";
import type { OfertaConComercio } from "../../types/oferta";
import {
  ALL_GESTION_STATUSES,
  filterGestionRows,
  type GestionFilters,
} from "../../utils/adminGestionFilters";
import GestionDetailPanel from "./GestionDetailPanel";

export default function GestionOfertas({
  searchQuery,
  statusFilter,
}: GestionFilters) {
  const { offers, loadError } = useAdminOffers();
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const visibleOffers = useMemo(
    () =>
      filterGestionRows(
        offers?.filter((offer) => offer.data.estado !== "eliminada") ?? null,
        { searchQuery, statusFilter },
        (offer) =>
          [
            offer.id,
            offer.data.id_producto,
            offer.data.id_comercio,
            offer.data.nombre_producto,
            offer.comercio?.businessName,
          ]
            .filter(Boolean)
            .join(" "),
        (offer) => offer.data.estado,
      ),
    [offers, searchQuery, statusFilter],
  );
  const selectedOffer = visibleOffers?.find(
    (offer) => offer.id === selectedOfferId,
  );

  if (loadError) {
    return (
      <p className="error" role="alert">
        {loadError}
      </p>
    );
  }

  const columns: GestionTableColumn<OfertaConComercio>[] = [
    { header: "ID", cell: (offer) => `${offer.id.slice(-8)}`},
    { header: "Producto", cell: (offer) => offer.data.nombre_producto },
    {
      header: "Comercio",
      cell: (offer) => offer.comercio?.businessName ?? "Sin comercio",
    },
    {
      header: "Precio de oferta",
      cell: (offer) =>
        offer.data.precio_oferta.toLocaleString("es-ES", {
          style: "currency",
          currency: "EUR",
        }),
    },
    {
      header: "Cantidad disponible",
      cell: (offer) => offer.data.cantidad_disponible,
    },
    {
      header: "Fecha límite",
      cell: (offer) => offer.data.fecha_limite.toLocaleString("es-PE"),
    },
    {
      header: "Estado",
      cell: (offer) => (
        <div
          title={
            offer.data.estado.charAt(0).toUpperCase() +
            offer.data.estado.slice(1)
          }
          className={`cell-status cell-status-${offer.data.estado}`}
        />
      ),
      cellClassName: "static-cell",
    },
  ];

  return (
    <div className="gestion-upper">
      <BaseGestionTable
        columns={columns}
        rows={visibleOffers}
        rowKey={(offer) => offer.id}
        selectedRowKey={selectedOfferId ?? undefined}
        loadingMessage="Cargando ofertas…"
        emptyMessage={
          searchQuery.trim() || statusFilter !== ALL_GESTION_STATUSES
            ? "No hay ofertas que coincidan con los filtros."
            : "No hay ofertas disponibles para gestionar."
        }
        onRowClick={(offer) => setSelectedOfferId(offer.id)}
      />
      {selectedOffer && (
        <GestionDetailPanel
          title="Información de la oferta"
          onClose={() => setSelectedOfferId(null)}
          fields={[
            { label: "ID de oferta", value: selectedOffer.id },
            { label: "ID de producto", value: selectedOffer.data.id_producto },
            { label: "Producto", value: selectedOffer.data.nombre_producto },
            { label: "Comercio", value: selectedOffer.comercio?.businessName },
            { label: "ID de comercio", value: selectedOffer.data.id_comercio },
            { label: "Categoría", value: selectedOffer.data.id_categoria },
            { label: "Descripción", value: selectedOffer.data.descripcion },
            {
              label: "Precio original",
              value: selectedOffer.data.precio_original.toLocaleString("es-ES", {
                style: "currency",
                currency: "EUR",
              }),
            },
            {
              label: "Precio de oferta",
              value: selectedOffer.data.precio_oferta.toLocaleString("es-ES", {
                style: "currency",
                currency: "EUR",
              }),
            },
            { label: "Cantidad disponible", value: selectedOffer.data.cantidad_disponible },
            { label: "Horario de recojo", value: selectedOffer.data.horario_recojo },
            {
              label: "Fecha límite",
              value: selectedOffer.data.fecha_limite.toLocaleString("es-PE"),
            },
            { label: "Fecha de vencimiento", value: selectedOffer.data.fecha_vencimiento },
            {
              label: "Fecha de creación",
              value: selectedOffer.data.createdAt?.toLocaleString("es-PE"),
            },
            { label: "Estado", value: selectedOffer.data.estado },
          ]}
        />
      )}
    </div>
  );
}
