import { useState } from "react";
import {
  ALL_GESTION_STATUSES,
  type GestionFilters,
} from "../../utils/adminGestionFilters";
import GestionComercio from "./GestionComercio";
import GestionConsumidor from "./GestionConsumidor";
import GestionOfertas from "./GestionOfertas";
import GestionReservas from "./GestionReservas";

export type AdminManagementSection =
  | "consumidor"
  | "comercio"
  | "reservas"
  | "ofertas";

export interface ManagementData {
  key: string;
  info: any;
}

const MANAGEMENT_SECTION_TITLES: Record<AdminManagementSection, string> = {
  consumidor: "Consumidores",
  comercio: "Comercios",
  reservas: "Reservas",
  ofertas: "Ofertas",
};

const MANAGEMENT_STATUSES: Record<
  AdminManagementSection,
  Array<{ value: string; label: string }>
> = {
  consumidor: [
    { value: "activa", label: "Activa" },
    { value: "suspendida", label: "Suspendida" },
    { value: "pendiente", label: "Pendiente" },
  ],
  comercio: [
    { value: "activa", label: "Activa" },
    { value: "suspendida", label: "Suspendida" },
    { value: "pendiente", label: "Pendiente" },
  ],
  reservas: [
    { value: "pendiente", label: "Pendiente" },
    { value: "confirmada", label: "Confirmada" },
    { value: "cancelada", label: "Cancelada" },
    { value: "vencida", label: "Vencida" },
  ],
  ofertas: [
    { value: "disponible", label: "Disponible" },
    { value: "suspendida", label: "Suspendida" },
    { value: "agotada", label: "Agotada" },
  ],
};

export default function AdminGestion({
  section,
}: {
  section: AdminManagementSection;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL_GESTION_STATUSES);

  const filters: GestionFilters = { searchQuery, statusFilter };
  const managementSections = {
    consumidor: <GestionConsumidor {...filters} />,
    comercio: <GestionComercio {...filters} />,
    reservas: <GestionReservas {...filters} />,
    ofertas: <GestionOfertas {...filters} />,
  };

  return (
    <div className="admin-management">
      <h1 className="admin-title">{MANAGEMENT_SECTION_TITLES[section]}</h1>
      <div className="gestion-filters">
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder={`Buscar ${MANAGEMENT_SECTION_TITLES[section].toLocaleLowerCase("es")}`}
          aria-label="Buscar en gestión"
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filtrar por estado"
        >
          <option value={ALL_GESTION_STATUSES}>Todos los estados</option>
          {MANAGEMENT_STATUSES[section].map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </div>
      <div className="management-container">
        {managementSections[section]}
      </div>
    </div>
  );
}
