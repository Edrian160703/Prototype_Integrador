import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import BaseGestionTable, {
  type GestionTableColumn,
} from "../../src/components/admin/BaseGestionTable";

afterEach(cleanup);

interface Row {
  id: string;
  name: string;
}

const columns: GestionTableColumn<Row>[] = [
  { header: "ID", cell: (row) => row.id },
  { header: "Nombre", cell: (row) => row.name },
];

describe("BaseGestionTable", () => {
  it("renders a configurable loading message across all columns", () => {
    render(
      <BaseGestionTable
        columns={columns}
        rows={null}
        rowKey={(row) => row.id}
        loadingMessage="Cargando registros…"
      />,
    );

    expect(screen.getByText("Cargando registros…")).toBeTruthy();
    expect(screen.getByRole("cell").getAttribute("colspan")).toBe("2");
  });

  it("renders configured rows and forwards row clicks", () => {
    const onRowClick = vi.fn();
    const row = { id: "store-1", name: "La Esquina" };

    render(
      <BaseGestionTable
        columns={columns}
        rows={[row]}
        rowKey={(item) => item.id}
        onRowClick={onRowClick}
        rowClassName={() => "gestion-row-selected"}
      />,
    );

    expect(screen.getByText("La Esquina")).toBeTruthy();
    fireEvent.click(screen.getByText("La Esquina"));
    expect(onRowClick).toHaveBeenCalledWith(row);
    expect(screen.getByRole("row", { name: /store-1 La Esquina/ }).className)
      .toBe("gestion-row-selected");
  });

  it("renders an empty state when supplied", () => {
    render(
      <BaseGestionTable
        columns={columns}
        rows={[]}
        rowKey={(row) => row.id}
        emptyMessage="No hay registros."
      />,
    );

    expect(screen.getByText("No hay registros.")).toBeTruthy();
  });
});
