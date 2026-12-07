import { ImageOff } from 'lucide-react';
import { useState } from 'react';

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

export { ListError as RoomError, Pagination as RoomPagination } from '../../components/ui/ListControls.jsx';
