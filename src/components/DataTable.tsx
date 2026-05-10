import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "./FormField";

export function DataTable<T>({
  rows,
  columns,
  pageSize = 10,
  loading = false,
  emptyMessage = "No records found.",
}: {
  rows: T[];
  columns: ColumnDef<T, unknown>[];
  pageSize?: number;
  loading?: boolean;
  emptyMessage?: string;
}) {
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize } },
  });

  if (loading) {
    return (
      <div className="card table-wrap">
        <div className="loading-state" aria-live="polite" aria-busy="true">
          <div style={{ width: "min(520px, 100%)", display: "grid", gap: 14 }}>
            <div className="skeleton" style={{ width: "65%" }} />
            <div className="skeleton" />
            <div className="skeleton" style={{ width: "84%" }} />
            <div className="skeleton" style={{ width: "52%" }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card table-wrap">
      {rows.length === 0 ? (
        <div className="empty-state">{emptyMessage}</div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id}>
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="table-footer">
        <div style={{ color: "var(--muted)" }}>
          Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="secondary" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
            Prev
          </Button>
          <Button variant="secondary" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
