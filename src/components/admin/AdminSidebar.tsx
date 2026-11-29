import { Link } from "react-router-dom";
import logo from "../../assets/images/logo_thin.png";

export const SIDEBAR_ITEMS: AdminSidebarItem[] = [
  { key: "resumen", label: "Resumen", icon: "summary" },
  { key: "consumidor", label: "Consumidores", icon: "consumers" },
  { key: "comercio", label: "Comercios", icon: "stores" },
  { key: "reservas", label: "Reservas", icon: "reservations" },
  { key: "ofertas", label: "Ofertas", icon: "offers" },
  { key: "estadisticas", label: "Estadísticas", icon: "statistics" },
];

type AdminSidebarItem = {
  key: string;
  label: string;
  icon:
    | "summary"
    | "sparkles"
    | "consumers"
    | "stores"
    | "reservations"
    | "offers"
    | "statistics";
};

type AdminSidebarProps = {
  activeItem: string;
  onSelect: (key: string) => void;
};

function SidebarIcon({ name }: { name: AdminSidebarItem["icon"] }) {
  if (name === "summary") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M7 16v-3M12 16V8M17 16v-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "sparkles") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 3l1.35 4.65L18 9l-4.65 1.35L12 15l-1.35-4.65L6 9l4.65-1.35L12 3z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M18.5 14l.75 2.25L21.5 17l-2.25.75L18.5 20l-.75-2.25L15.5 17l2.25-.75L18.5 14z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "consumers") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle
          cx="9"
          cy="8"
          r="3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M3.5 20v-1.5a5.5 5.5 0 0111 0V20h-11zM16 5.5a3 3 0 010 5.8M17 14a4.5 4.5 0 013.5 4.4V20h-3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "stores") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0M9 20v-6h6v6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "reservations") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect
          x="3"
          y="5"
          width="18"
          height="16"
          rx="2.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <path
          d="M7 3v4M17 3v4M3 10h18M12 13v3l2 1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "offers") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M20 13l-7 7-10-10V3h7l10 10z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 19V5M4 19h16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M7 15l3.5-4 3 2 5.5-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="7" r="1.5" fill="currentColor" />
    </svg>
  );
}

export default function AdminSidebar({
  activeItem,
  onSelect,
}: AdminSidebarProps) {
  return (
    <>
      <nav
        className={`admin-sidebar`}
        aria-label="Navegación del panel administrativo"
      >
        <Link className="logo" to={"/"}>
          <img src={logo} />
        </Link>
        

        {SIDEBAR_ITEMS.map((item) => {
          const isActive = activeItem === item.key;

          return (
            <button
              key={item.key}
              type="button"
              className={`admin-sidebar-item ${isActive ? "admin-sidebar-item-active" : ""}`}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onSelect(item.key)}
            >
              <span className="item-icon">
                <SidebarIcon name={item.icon} />
              </span>
              <span className="item-label">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
