import useAdminDashboard from "../../hooks/useAdminDashboard";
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

export default function AdminGestion({
  section,
}: {
  section: AdminManagementSection;
}) {
  const { loadError } = useAdminDashboard();

  if (loadError) {
    return (
      <div className="admin-management">
        <h1 className="admin-title">{MANAGEMENT_SECTION_TITLES[section]}</h1>
        <div className="error">Ocurrio un error inesperado: {loadError}</div>
      </div>
    );
  }

  const managementSections = {
    consumidor: <GestionConsumidor />,
    comercio: <GestionComercio />,
    reservas: <GestionReservas />,
    ofertas: <GestionOfertas />,
  };

  return (
    <div className="admin-management">
      <h1 className="admin-title">{MANAGEMENT_SECTION_TITLES[section]}</h1>
      <div className="management-container">
        {managementSections[section]}
      </div>
    </div>
  );
}
