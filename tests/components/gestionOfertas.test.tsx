import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GestionOfertas from "../../src/components/admin/GestionOfertas";

const mocks = vi.hoisted(() => ({
  offers: [] as unknown[],
}));

vi.mock("../../src/hooks/useAdminOffers", () => ({
  default: () => ({ offers: mocks.offers, loadError: null }),
}));

afterEach(cleanup);

beforeEach(() => {
  mocks.offers = [
    {
      id: "offer-123",
      comercio: { businessName: "La Esquina" },
      data: {
        id_producto: "product-1",
        id_comercio: "store-1",
        id_categoria: "panaderia",
        nombre_producto: "Pan integral",
        descripcion: "Pan recién horneado",
        precio_original: 12,
        precio_oferta: 8,
        cantidad_disponible: 3,
        horario_recojo: "18:00 - 20:00",
        fecha_limite: new Date("2026-12-01T18:00:00"),
        estado: "disponible",
      },
    },
  ];
});

describe("GestionOfertas", () => {
  it("shows offers returned by the dedicated offers hook", () => {
    render(<GestionOfertas searchQuery="" statusFilter="todos" />);

    expect(screen.getByText("Pan integral")).toBeTruthy();
    expect(screen.getByTitle("Disponible")).toBeTruthy();
  });

  it("shows full offer information when a table field is clicked", () => {
    render(<GestionOfertas searchQuery="" statusFilter="todos" />);

    fireEvent.click(screen.getByText("Pan integral"));

    const details = screen.getByRole("region", {
      name: "Información de la oferta",
    });
    expect(within(details).getByText("Pan recién horneado")).toBeTruthy();
    expect(within(details).getByText("La Esquina")).toBeTruthy();
  });
});
