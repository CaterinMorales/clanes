import { useMemo, useState } from 'react';
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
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

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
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
          onChange={(event) => setGlobalFilter(event.target.value)}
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
    </div>
  );
}
