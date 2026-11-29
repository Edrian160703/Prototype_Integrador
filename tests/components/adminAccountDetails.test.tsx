import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GestionComercio from "../../src/components/admin/GestionComercio";
import GestionConsumidor from "../../src/components/admin/GestionConsumidor";

const mocks = vi.hoisted(() => ({
  users: [] as unknown[],
  stores: [] as unknown[],
  handleUserStatusChange: vi.fn(),
  handleStoreStatusChange: vi.fn(),
}));

vi.mock("../../src/hooks/useAdminAccounts", () => ({
  default: () => ({
    users: mocks.users,
    stores: mocks.stores,
    loadError: null,
    handleUserStatusChange: mocks.handleUserStatusChange,
    handleStoreStatusChange: mocks.handleStoreStatusChange,
  }),
}));

afterEach(cleanup);

beforeEach(() => {
  mocks.users = [
    {
      id: "consumer-123456789",
      role: "consumer",
      displayName: "Ada Lovelace",
      email: "ada@example.com",
      dni: "12345678",
      phone: "987654321",
      status: "activa",
      createdAt: new Date("2026-01-01T10:00:00"),
      lastActiveAt: new Date("2026-01-02T10:00:00"),
    },
  ];
  mocks.stores = [
    {
      id: "store-123456789",
      role: "store",
      displayName: "La Esquina",
      email: "store@example.com",
      ruc: "20123456789",
      address: "Calle 1",
      phone: "987654321",
      status: "activa",
      createdAt: new Date("2026-01-01T10:00:00"),
      lastActiveAt: new Date("2026-01-02T10:00:00"),
    },
  ];
});

describe("admin account details", () => {
  it("shows consumer information after clicking any table field", () => {
    render(<GestionConsumidor searchQuery="" statusFilter="todos" />);

    fireEvent.click(screen.getByText("ada@example.com"));

    const details = screen.getByRole("region", {
      name: "Información del consumidor",
    });
    expect(within(details).getByText("Ada Lovelace")).toBeTruthy();
    expect(within(details).getByText("12345678")).toBeTruthy();
    expect(
      screen.getByRole("row", { name: /ada@example.com/ }).getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("shows commerce information after selecting its table row", () => {
    render(<GestionComercio searchQuery="" statusFilter="todos" />);

    fireEvent.click(screen.getByText("20123456789"));

    const details = screen.getByRole("region", {
      name: "Información del comercio",
    });
    expect(within(details).getByText("La Esquina")).toBeTruthy();
    expect(within(details).getByText("Calle 1")).toBeTruthy();
  });
});
