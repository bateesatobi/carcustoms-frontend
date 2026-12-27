import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, Search, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { tr } from '../i18n';

export interface FilterOption {
  value: string;
  label: string;
}

export function useTableState<T>(
  items: T[],
  options: {
    searchFn: (item: T, query: string) => boolean;
    filterFn?: (item: T, filterValue: string) => boolean;
    initialPageSize?: number;
    initialFilter?: string;
  }
) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(options.initialFilter ?? 'ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(options.initialPageSize ?? 5);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'ALL' && options.filterFn && !options.filterFn(item, filter)) {
        return false;
      }
      if (q && !options.searchFn(item, q)) {
        return false;
      }
      return true;
    });
  }, [items, search, filter, options.searchFn, options.filterFn]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [search, filter, pageSize]);

  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  return {
    search,
    setSearch,
    filter,
    setFilter,
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    filtered,
    paginated,
    pageItems: paginated,
    totalItems: filtered.length,
    totalPages,
  };
}

export const TableToolbar: React.FC<{
  search: string;
  onSearchChange: (v: string) => void;
  placeholder?: string;
  filter?: string;
  onFilterChange?: (v: string) => void;
  filterOptions?: FilterOption[];
  totalCount: number;
  rightSlot?: React.ReactNode;
}> = ({
  search,
  onSearchChange,
  placeholder,
  filter,
  onFilterChange,
  filterOptions,
  totalCount,
  rightSlot,
}) => {
  const { lang } = useApp();
  const defaultPlaceholder = tr(
    lang,
    'Rechercher dans le tableau…',
    'Search table records…',
    'Gï na yâ tî tâbëlo…'
  );

  return (
    <div className="px-3.5 sm:px-4 py-2.5 bg-[#FAFBFD] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0 sm:min-w-[220px]">
        <div className="relative flex-1 w-full sm:max-w-md min-w-[160px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder ?? defaultPlaceholder}
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-[#CFD9E3] rounded-md text-[#102030] placeholder:text-slate-400 focus:outline-none focus:border-sovereign-800"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {filterOptions && filterOptions.length > 0 && onFilterChange && (
          <div className="inline-flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={filter ?? 'ALL'}
              onChange={(e) => onFilterChange(e.target.value)}
              className="border border-[#CFD9E3] bg-white rounded-md px-2.5 py-1.5 text-xs font-medium text-sovereign-900 focus:outline-none focus:border-sovereign-800"
            >
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <span className="font-mono text-[11px] text-slate-500">
          {totalCount} {tr(lang, 'résultat(s)', 'result(s)', 'yê')}
        </span>
        {rightSlot}
      </div>
    </div>
  );
};

export const TablePagination: React.FC<{
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (sz: number) => void;
}> = ({ page, totalPages, totalItems, pageSize, onPageChange, onPageSizeChange }) => {
  const { lang } = useApp();
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let first = Math.max(1, page - 2);
    const last = Math.min(totalPages, first + maxButtons - 1);
    if (last - first + 1 < maxButtons) {
      first = Math.max(1, last - maxButtons + 1);
    }
    for (let i = first; i <= last; i++) pages.push(i);
    return pages;
  }, [page, totalPages]);

  return (
    <div className="px-4 py-2.5 bg-[#FAFBFD] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
      <div className="flex items-center gap-2.5">
        <span className="font-mono">
          {tr(lang, 'Affichage', 'Showing', 'Bâa')} <strong>{start}–{end}</strong> {tr(lang, 'sur', 'of', 'na ndö')} <strong>{totalItems}</strong>
        </span>
        <label className="inline-flex items-center gap-1.5 text-slate-500">
          <span>{tr(lang, 'Lignes :', 'Rows:', 'Lignes:')}</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="border border-[#CFD9E3] bg-white rounded px-1.5 py-0.5 font-mono text-[11px] text-sovereign-900"
          >
            {[5, 10, 25, 50].map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-0.5 px-2 py-1 rounded border border-[#CFD9E3] bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-sovereign-900 font-medium"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{tr(lang, 'Préc.', 'Prev', 'Kîri')}</span>
        </button>

        {pageNumbers.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onPageChange(n)}
            className={`min-w-[26px] px-2 py-1 rounded font-mono font-semibold border transition-colors ${
              n === page
                ? 'bg-sovereign-900 text-white border-sovereign-900'
                : 'bg-white text-slate-700 border-[#CFD9E3] hover:bg-slate-50'
            }`}
          >
            {n}
          </button>
        ))}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-0.5 px-2 py-1 rounded border border-[#CFD9E3] bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed text-sovereign-900 font-medium"
        >
          <span className="hidden sm:inline">{tr(lang, 'Suiv.', 'Next', 'Pëkë')}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
