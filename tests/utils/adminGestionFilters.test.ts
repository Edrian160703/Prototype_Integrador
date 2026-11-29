import { describe, expect, it } from "vitest";
import {
  ALL_GESTION_STATUSES,
  filterGestionRows,
} from "../../src/utils/adminGestionFilters";

const records = [
  { name: "José Pérez", status: "activa" },
  { name: "Ana Díaz", status: "suspendida" },
  { name: "José López", status: "suspendida" },
];

describe("filterGestionRows", () => {
  it("filters by accent-insensitive search and status together", () => {
    expect(
      filterGestionRows(
        records,
        { searchQuery: "jose", statusFilter: "suspendida" },
        (record) => record.name,
        (record) => record.status,
      ),
    ).toEqual([{ name: "José López", status: "suspendida" }]);
  });

  it("preserves loading state and supports all statuses", () => {
    expect(
      filterGestionRows(
        null,
        { searchQuery: "", statusFilter: ALL_GESTION_STATUSES },
        (record) => record.name,
        (record) => record.status,
      ),
    ).toBeNull();
    expect(
      filterGestionRows(
        records,
        { searchQuery: "", statusFilter: ALL_GESTION_STATUSES },
        (record) => record.name,
        (record) => record.status,
      ),
    ).toEqual(records);
  });
});
