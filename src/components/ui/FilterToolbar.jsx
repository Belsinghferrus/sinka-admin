import { RotateCcw } from 'lucide-react';
import Button from './Button.jsx';
import CustomDropdown from './CustomDropdown.jsx';
import SearchBar from './SearchBar.jsx';

export function FilterTabs({ label, options, value, onChange, className = '' }) {
  return (
    <div role="group" aria-label={label} className={`flex min-w-0 items-center gap-1 overflow-x-auto px-1 py-1 ${className}`}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => { if (!selected) onChange?.(option.value); }}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${selected ? 'bg-brand-primary text-white focus-visible:outline-offset-[-2px] focus-visible:outline-white' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'}`}
          >
            {option.label}
            {option.count != null && <span className={`rounded-full px-1.5 tabular-nums ${selected ? 'bg-white/15' : 'bg-stone-100'}`}>{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export default function FilterToolbar({
  search, filters = [], sort, tabs, count, pending = false, onReset, canReset = false, children,
}) {
  const dropdowns = sort ? [...filters, sort] : filters;
  const applyFilter = (onChange, value) => {
    search?.onApply?.();
    onChange(value);
  };
  const columns = {
    0: 'grid-cols-1',
    1: 'sm:grid-cols-[minmax(0,1fr)_12rem]',
    2: 'sm:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
  };
  const singleRow = search && dropdowns.length === 1;
  return (
    <section aria-label="List filters" className="min-w-0 space-y-3 rounded-lg border border-stone-200 bg-white p-3 sm:p-4">
      {tabs && <FilterTabs {...tabs} onChange={(value) => applyFilter(tabs.onChange, value)} className="-mx-1" />}
      {(search || dropdowns.length > 0) && (
        <div className={`grid min-w-0 gap-3 ${columns[dropdowns.length] ?? 'sm:grid-cols-2 xl:grid-cols-4'}`}>
          {search && (
            <SearchBar
              className={singleRow ? '' : 'col-span-full'}
              type="text"
              onClear={() => search.onChange('')}
              aria-label={search.label}
              placeholder={search.placeholder}
              value={search.value}
              maxLength={search.maxLength}
              onChange={(event) => search.onChange(event.target.value)}
            />
          )}
          {dropdowns.map(({ label, action, onChange, ...props }) => (
            <div key={label} className="min-w-0">
              <CustomDropdown aria-label={label} {...props} onChange={(value) => applyFilter(onChange, value)} />
              {action}
            </div>
          ))}
        </div>
      )}
      {children}
      {(count != null || pending || onReset) && (
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-stone-100 pt-2">
          <p role="status" aria-busy={pending} className="text-xs tabular-nums text-stone-600">
            {pending && count == null ? 'Loading results…' : count != null ? `${count.toLocaleString()} ${count === 1 ? 'result' : 'results'}${pending ? ' · Updating…' : ''}` : ''}
          </p>
          {onReset && (
            <Button variant="ghost" size="sm" disabled={!canReset} onClick={onReset} className={canReset ? '' : 'invisible'}>
              <RotateCcw className="mr-1.5 size-3.5" aria-hidden="true" /> Reset filters
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
