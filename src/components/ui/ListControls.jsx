import { AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button.jsx';

export function ListError({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 break-words">{message}</p>
      {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

export function Pagination({ meta, onPage, label, pending = false }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-2 text-sm text-stone-600">
      <span>Page {meta.page} of {meta.totalPages}</span>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" aria-label="Previous page" disabled={pending || meta.page <= 1} onClick={() => onPage(meta.page - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
        <Button size="sm" variant="outline" aria-label="Next page" disabled={pending || meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}><ChevronRight className="size-4" aria-hidden="true" /></Button>
      </div>
    </nav>
  );
}
