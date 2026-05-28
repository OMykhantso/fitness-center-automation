import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
export interface Column<T> {
  key: keyof T;
  label: string;
  render?: (value: any, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
}

interface DataTableProps<T extends { id?: string | number }> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (row: T) => void;
  hoverable?: boolean;
}

export default function DataTable<T extends { id?: string | number }>({
  data,
  columns,
  onRowClick,
  hoverable = true,
}: DataTableProps<T>) {
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  const sortedData = sortConfig
    ? [...data].sort((a, b) => {
        const aValue = a[sortConfig.key as keyof T];
        const bValue = b[sortConfig.key as keyof T];

        if (aValue === bValue) return 0;
        const comparison = aValue > bValue ? 1 : -1;
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      })
    : data;

  const handleSort = (key: string) => {
    setSortConfig({
      key,
      direction: sortConfig?.key === key && sortConfig?.direction === 'asc' ? 'desc' : 'asc',
    });
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-700/50">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-700/50 bg-slate-800/50">
            {columns.map((col) => (
              <th
                key={String(col.key)}
                onClick={() => col.sortable && handleSort(String(col.key))}
                className={`px-6 py-4 text-left text-sm font-semibold text-slate-300 ${
                  col.sortable ? 'cursor-pointer hover:text-white transition-colors' : ''
                }`}
                style={{ width: col.width }}
              >
                <div className="flex items-center space-x-2">
                  <span>{col.label}</span>
                  {col.sortable && sortConfig?.key === String(col.key) && (
                    <>
                      {sortConfig.direction === 'asc' ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-700/50">
          {sortedData.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-12 text-center text-slate-400">
                Немає даних
              </td>
            </tr>
          ) : (
            sortedData.map((row) => (
              <tr
                key={row.id || Math.random()}
                onClick={() => onRowClick?.(row)}
                className={`${
                  hoverable
                    ? 'hover:bg-slate-800/50 transition-colors cursor-pointer'
                    : ''
                }`}
              >
                {columns.map((col) => (
                  <td key={String(col.key)} className="px-6 py-4 text-sm text-slate-300">
                    {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '-')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
