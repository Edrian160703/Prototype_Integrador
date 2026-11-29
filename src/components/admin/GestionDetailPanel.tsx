import type { ReactNode } from "react";

export interface GestionDetailField {
  label: string;
  value: ReactNode;
}

export default function GestionDetailPanel({
  title,
  fields,
  onClose,
}: {
  title: string;
  fields: GestionDetailField[];
  onClose: () => void;
}) {
  return (
    <section className="gestion-detail-panel" aria-label={title}>
      <header className="gestion-detail-header">
        <div>
          <p>Detalle del registro seleccionado</p>
          <h2>{title}</h2>
        </div>
        <button
          type="button"
          className="gestion-detail-close"
          onClick={onClose}
          aria-label="Cerrar información"
        >
          ×
        </button>
      </header>
      <dl className="gestion-detail-fields">
        {fields.map(({ label, value }) => (
          <div className="gestion-detail-field" key={label}>
            <dt>{label}</dt>
            <dd>{value ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
