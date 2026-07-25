import { useMemo, useState } from 'react';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import styles from './DataTable.module.scss';

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  fileName?: string;
  emptyMessage?: string;
}

export function DataTable<T>({
  data,
  columns,
  fileName = 'datos',
  emptyMessage = 'No hay datos para mostrar.',
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter, pagination },
    // autoResetPageIndex (default de la librería) resetea a la página 1 cada
    // vez que `getCoreRowModel` recomputa — lo cual pasa con CUALQUIER nueva
    // referencia del array `data`, no solo cuando cambia la cantidad de
    // filas. Como cada refetch/actualización de la query trae un array
    // nuevo aunque el contenido sea básicamente el mismo, dejarlo en su
    // default hacía que editar una fila (guardar un campo) resetara la
    // paginación a la página 1 sin que el usuario haya tocado el buscador
    // ni el orden. Se desactiva acá y se resetea a mano solo cuando el
    // usuario realmente cambia el orden (abajo) o el filtro (en el input
    // de búsqueda, más abajo en el JSX).
    autoResetPageIndex: false,
    onSortingChange: (updater) => {
      setSorting(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const exportRows = useMemo(() => {
    const headers = table
      .getVisibleLeafColumns()
      .map((column) => String(column.columnDef.header ?? column.id));
    const rows = table
      .getFilteredRowModel()
      .rows.map((row) =>
        row.getVisibleCells().map((cell) => String(cell.getValue() ?? '')),
      );
    return { headers, rows };
  }, [table]);

  function exportToExcel() {
    const sheet = XLSX.utils.aoa_to_sheet([
      exportRows.headers,
      ...exportRows.rows,
    ]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, 'Datos');
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
  }

  function exportToPdf() {
    const doc = new jsPDF();
    autoTable(doc, {
      head: [exportRows.headers],
      body: exportRows.rows,
    });
    doc.save(`${fileName}.pdf`);
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <input
          type="text"
          className={styles.search}
          placeholder="Buscar..."
          value={globalFilter}
          onChange={(event) => {
            setGlobalFilter(event.target.value);
            setPagination((prev) => ({ ...prev, pageIndex: 0 }));
          }}
        />
        <div className={styles.exportButtons}>
          <button type="button" onClick={exportToExcel}>
            Exportar Excel
          </button>
          <button type="button" onClick={exportToPdf}>
            Exportar PDF
          </button>
        </div>
      </div>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    onClick={header.column.getToggleSortingHandler()}
                    className={
                      header.column.getCanSort() ? styles.sortable : undefined
                    }
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                    {{
                      asc: ' ▲',
                      desc: ' ▼',
                    }[header.column.getIsSorted() as string] ?? ''}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className={styles.emptyRow}>
                  {emptyMessage}
                </td>
              </tr>
            )}
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {table.getPageCount() > 0 && (
        <div className={styles.pagination}>
          <div className={styles.pageSize}>
            <label htmlFor="page-size">Filas por página</label>
            <select
              id="page-size"
              value={pagination.pageSize}
              onChange={(event) => table.setPageSize(Number(event.target.value))}
            >
              {[10, 20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.pageControls}>
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Anterior
            </button>
            <span>
              Página {table.getState().pagination.pageIndex + 1} de{' '}
              {table.getPageCount()}
            </span>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
