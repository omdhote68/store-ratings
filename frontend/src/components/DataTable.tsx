import { ReactNode } from 'react';
import { Page } from '../lib/types';

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  /** Server sort key. Omit for columns that cannot be sorted. */
  sortKey?: string;
}

interface Props<T> {
  columns: Column<T>[];
  page: Page<T> | null | undefined;
  rowKey: (row: T) => number;
  sortBy: string;
  order: 'asc' | 'desc';
  onSort: (key: string) => void;
  onPage: (page: number) => void;
  empty: string;
}

export function DataTable<T>({ columns, page, rowKey, sortBy, order, onSort, onPage, empty }: Props<T>) {
  if (!page) return <p className="muted">Loading…</p>;
  const pages = Math.max(1, Math.ceil(page.total / page.limit));
  const sortable = columns.filter((c) => c.sortKey);

  return (
    <>
      {/* Column headers are hidden on narrow screens, so offer sorting here instead. */}
      <label className="mobile-sort">
        Sort by
        <select value={sortBy} onChange={(e) => onSort(e.target.value)}>
          {sortable.map((c) => (
            <option key={c.sortKey} value={c.sortKey}>
              {c.header}
            </option>
          ))}
        </select>
        <button type="button" className="secondary" onClick={() => onSort(sortBy)}>
          {order === 'asc' ? 'Ascending ▲' : 'Descending ▼'}
        </button>
      </label>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.header} aria-sort={c.sortKey === sortBy ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {c.sortKey ? (
                    <button type="button" className="sort" onClick={() => onSort(c.sortKey!)}>
                      {c.header}
                      <span aria-hidden="true">{c.sortKey === sortBy ? (order === 'asc' ? ' ▲' : ' ▼') : ' ↕'}</span>
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.items.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((c) => (
                  <td key={c.header} data-label={c.header}>
                    <div>{c.render(row)}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {page.items.length === 0 && <p className="muted center">{empty}</p>}
      <div className="pager">
        <span className="muted">{page.total} total</span>
        <button type="button" className="secondary" disabled={page.page <= 1} onClick={() => onPage(page.page - 1)}>
          Previous
        </button>
        <span>
          Page {page.page} of {pages}
        </span>
        <button type="button" className="secondary" disabled={page.page >= pages} onClick={() => onPage(page.page + 1)}>
          Next
        </button>
      </div>
    </>
  );
}
