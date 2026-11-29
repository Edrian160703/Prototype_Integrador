import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GestionReservas from "../../src/components/admin/GestionReservas";

const mocks = vi.hoisted(() => ({
  accounts: {} as Record<string, unknown>,
  offers: [] as unknown[],
  reservations: [] as unknown[],
  handleReservationStatusChange: vi.fn(),
}));

vi.mock("../../src/hooks/useAdminAccounts", () => ({
  default: () => ({ ...mocks.accounts }),
}));

vi.mock("../../src/hooks/useAdminOffers", () => ({
  default: () => ({ offers: mocks.offers, loadError: null }),
}));

vi.mock("../../src/hooks/useAdminReservations", () => ({
  default: () => ({
    reservations: mocks.reservations,
    loadError: null,
    handleReservationStatusChange: mocks.handleReservationStatusChange,
  }),
}));

afterEach(cleanup);

beforeEach(() => {
  mocks.accounts = {
    users: [
      {
        id: "user-1",
        role: "consumer",
        displayName: "Ada Lovelace",
        email: "ada@example.com",
        status: "activa",
        createdAt: new Date("2026-01-01"),
        lastActiveAt: new Date("2026-01-02"),
      },
    ],
    stores: [
      {
        id: "store-1",
        role: "store",
        displayName: "La Esquina",
        email: "store@example.com",
        status: "activa",
        createdAt: new Date("2026-01-01"),
        lastActiveAt: new Date("2026-01-02"),
      },
    ],
    loadError: null,
  };
  mocks.offers = [
    {
      id: "offer-1",
      comercio: null,
      data: {
        id_producto: "product-1",
        id_comercio: "store-1",
        nombre_producto: "Pan integral",
      },
    },
  ];
  mocks.reservations = [
    {
      id_reserva: "reservation-1",
      id_usuario: "user-1",
      email_usuario: "ada@example.com",
      id_producto: "offer-1",
      fecha_reserva: new Date("2026-05-10T12:00:00"),
      cantidad: 2,
      estado_reserva: "pendiente",
    },
  ];
  mocks.handleReservationStatusChange.mockReset().mockResolvedValue(undefined);
});

describe("GestionReservas", () => {
  it("shows reservation data joined with consumer, store, and offer", async () => {
    render(<GestionReservas searchQuery="" statusFilter="todos" />);

    expect(await screen.findByText("Pan integral")).toBeTruthy();
    expect(screen.getByText("Ada Lovelace (ada@example.com)")).toBeTruthy();
    expect(screen.getByText("La Esquina")).toBeTruthy();
    expect(screen.getByTitle("Pendiente")).toBeTruthy();
  });

  it("shows reservation details after selecting a table field", async () => {
    render(<GestionReservas searchQuery="" statusFilter="todos" />);

    fireEvent.click(await screen.findByText("Pan integral"));

    const details = screen.getByRole("region", {
      name: "Información de la reserva",
    });
    expect(within(details).getByText("reservation-1")).toBeTruthy();
    expect(within(details).getByText("Ada Lovelace")).toBeTruthy();
    expect(within(details).getByText("La Esquina")).toBeTruthy();
  });

  it("confirms a reservation only after dialog confirmation", async () => {
    render(<GestionReservas searchQuery="" statusFilter="todos" />);

    const confirmButton = await screen.findByRole("button", {
      name: "Confirmar",
    });
    fireEvent.click(confirmButton);

    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("confirmar esta reserva");
    expect(mocks.handleReservationStatusChange).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Confirmar" }));

    expect(mocks.handleReservationStatusChange).toHaveBeenCalledWith(
      "reservation-1",
      "confirmada",
    );
    expect(await screen.findByTitle("Confirmada")).toBeTruthy();
  });
});
