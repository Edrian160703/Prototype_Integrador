export const ALL_GESTION_STATUSES = "todos";

export interface GestionFilters {
  searchQuery: string;
  statusFilter: string;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

export function filterGestionRows<Row>(
  rows: Row[] | null,
  { searchQuery, statusFilter }: GestionFilters,
  getSearchText: (row: Row) => string,
  getStatus: (row: Row) => string,
): Row[] | null {
  if (rows === null) return null;

  const query = normalizeText(searchQuery.trim());
  const status = normalizeText(statusFilter);

  return rows.filter((row) => {
    const matchesQuery =
      query === "" || normalizeText(getSearchText(row)).includes(query);
    const matchesStatus =
      status === ALL_GESTION_STATUSES ||
      normalizeText(getStatus(row)) === status;

    return matchesQuery && matchesStatus;
  });
}
