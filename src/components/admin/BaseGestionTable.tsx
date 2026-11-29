import { Component, type Key, type ReactNode } from "react";

export interface GestionTableColumn<Row> {
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  headerClassName?: string;
  cellClassName?: string;
}

interface BaseGestionTableProps<Row> {
  columns: GestionTableColumn<Row>[];
  rows: Row[] | null;
  rowKey: (row: Row) => Key;
  selectedRowKey?: Key;
  className?: string;
  loadingMessage?: ReactNode;
  emptyMessage?: ReactNode;
  rowClassName?: (row: Row) => string | undefined;
  onRowClick?: (row: Row) => void;
}

export default class BaseGestionTable<Row> extends Component<
  BaseGestionTableProps<Row>
> {
  render() {
    const {
      columns,
      rows,
      rowKey,
      selectedRowKey,
      className = "tabla-main",
      loadingMessage = "Cargando…",
      emptyMessage,
      rowClassName,
      onRowClick,
    } = this.props;

    return (
      <table className={className}>
        <thead>
          <tr>
            {columns.map((column, index) => (
              <th className={column.headerClassName} key={index}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows === null ? (
            <tr>
              <td colSpan={columns.length}>{loadingMessage}</td>
            </tr>
          ) : rows.length === 0 ? (
            emptyMessage === undefined ? null : (
              <tr>
                <td colSpan={columns.length}>{emptyMessage}</td>
              </tr>
            )
          ) : (
            rows.map((row) => {
              const key = rowKey(row);
              const isSelected = selectedRowKey === key;
              const rowClasses = [
                rowClassName?.(row),
                isSelected ? "gestion-row-selected" : undefined,
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <tr
                  key={key}
                  className={rowClasses || undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  aria-selected={onRowClick ? isSelected : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (event) => {
                          if (
                            event.target !== event.currentTarget ||
                            (event.key !== "Enter" && event.key !== " ")
                          ) {
                            return;
                          }
                          event.preventDefault();
                          onRowClick(row);
                        }
                      : undefined
                  }
                >
                  {columns.map((column, index) => (
                    <td className={column.cellClassName} key={index}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    );
  }
}
