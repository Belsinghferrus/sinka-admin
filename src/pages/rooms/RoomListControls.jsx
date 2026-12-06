import { AlertCircle, ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';

export function RoomImage({ src, alt = '', className = '' }) {
  const [failed, setFailed] = useState('');
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-warm text-stone-400 ${className}`}>
      {src && failed !== src
        ? <img src={src} alt={alt} onError={() => setFailed(src)} className="h-full min-h-0 w-full object-cover" />
        : <ImageOff className="size-4" aria-hidden="true" />}
    </span>
  );
}

export function RoomError({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 break-words">{message}</p>
      {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

export function RoomPagination({ meta, onPage, label }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-2 text-sm text-stone-600">
      <span>Page {meta.page} of {meta.totalPages}</span>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" aria-label="Previous page" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
        <Button size="sm" variant="outline" aria-label="Next page" disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)}><ChevronRight className="size-4" aria-hidden="true" /></Button>
      </div>
    </nav>
  );
}
