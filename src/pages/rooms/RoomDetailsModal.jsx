import { useEffect, useState } from 'react';
import { Armchair, Pencil } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx';
import roomService from '../../services/room.service.js';
import RoomDialog from './RoomDialog.jsx';
import { RoomError, RoomImage, RoomPagination } from './RoomListControls.jsx';

export default function RoomDetailsModal({ selected, onClose, onEdit, onStatusChanged }) {
  const id = selected._id;
  const [room, setRoom] = useState(null);
  const [roomError, setRoomError] = useState('');
  const [products, setProducts] = useState(null);
  const [productsError, setProductsError] = useState('');
  const [statusError, setStatusError] = useState('');
  const [page, setPage] = useState(1);
  const [retryRoom, setRetryRoom] = useState(0);
  const [retryProducts, setRetryProducts] = useState(0);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    setRoomError('');
    roomService.get(id, request.signal).then((value) => {
      if (!request.signal.aborted) setRoom(value);
    }).catch((error) => {
      if (!request.signal.aborted) setRoomError(error.message || 'Could not load room details.');
    });
    return () => request.abort();
  }, [id, retryRoom]);

  useEffect(() => {
    const request = new AbortController();
    setProducts(null);
    setProductsError('');
    roomService.listProducts(id, page, request.signal).then((value) => {
      if (!request.signal.aborted) setProducts(value);
    }).catch((error) => {
      if (!request.signal.aborted) setProductsError(error.message || 'Could not load assigned products.');
    });
    return () => request.abort();
  }, [id, page, retryProducts]);

  async function toggleStatus() {
    if (updating) return;
    setUpdating(true);
    setStatusError('');
    try {
      const updated = await roomService.setActive(id, !room.isActive);
      setRoom(updated);
      onStatusChanged(updated);
    } catch (error) {
      setStatusError(error.message || 'Could not update room status.');
    } finally {
      setUpdating(false);
    }
  }

  return (
    <RoomDialog
      title={room?.name ?? selected.name}
      subtitle={room?.slug ?? selected.slug}
      icon={Armchair}
      busy={updating}
      onClose={onClose}
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={updating}>Close</Button>
        {room && <>
          <Button variant="outline" onClick={toggleStatus} isLoading={updating}>{room.isActive ? 'Deactivate' : 'Activate'}</Button>
          <Button icon={Pencil} onClick={() => onEdit(room)} disabled={updating}>Edit Room</Button>
        </>}
      </>}
    >
      <div className="space-y-5">
        {roomError ? <RoomError message={roomError} onRetry={() => setRetryRoom((value) => value + 1)} /> : !room ? (
          <LoadingIndicator message="Loading room details..." />
        ) : (
          <section aria-label="Room details" className="space-y-3">
            {statusError && <RoomError message={statusError} />}
            {(room.thumbnail || room.bannerImage) && (
              <div className="grid gap-3 sm:grid-cols-2">
                {room.thumbnail && <RoomImage src={room.thumbnail} alt="Room thumbnail" className="h-28 w-full" />}
                {room.bannerImage && <RoomImage src={room.bannerImage} alt="Room banner" className="h-28 w-full" />}
              </div>
            )}
            <dl className="grid gap-3 text-sm sm:grid-cols-2 [&_dd]:break-words [&_dd]:text-stone-800 [&_dt]:font-medium [&_dt]:text-stone-600">
              <div><dt>Status</dt><dd>{room.isActive ? 'Active' : 'Inactive'}</dd></div>
              <div><dt>Homepage</dt><dd>{room.showOnHomepage ? 'Enabled' : 'Hidden'}</dd></div>
              <div><dt>Display order</dt><dd>{room.displayOrder}</dd></div>
              {room.shortLabel && <div><dt>Short label</dt><dd>{room.shortLabel}</dd></div>}
              {room.description && <div className="sm:col-span-2"><dt>Description</dt><dd className="whitespace-pre-wrap">{room.description}</dd></div>}
              {room.seoTitle && <div><dt>SEO title</dt><dd>{room.seoTitle}</dd></div>}
              {room.seoDescription && <div><dt>SEO description</dt><dd className="whitespace-pre-wrap">{room.seoDescription}</dd></div>}
            </dl>
          </section>
        )}
        <section aria-labelledby="assigned-products-title" className="space-y-3 border-t border-stone-200 pt-4">
          <h3 id="assigned-products-title" className="text-sm font-semibold">Assigned products{products ? ` (${products.meta.total})` : ''}</h3>
          {productsError ? <RoomError message={productsError} onRetry={() => setRetryProducts((value) => value + 1)} /> : !products ? (
            <LoadingIndicator message="Loading assigned products..." />
          ) : products.products.length ? (
            <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200">
              {products.products.map((product) => (
                <li key={product.id ?? product._id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <RoomImage src={product.thumbnail || product.images?.[0]?.url} className="size-9" />
                  <div className="min-w-0 flex-1"><p className="break-words font-medium">{product.name}</p>{product.sku && <p className="break-words text-xs text-stone-600">{product.sku}</p>}</div>
                  <span className="text-xs text-stone-600">{product.isActive ? 'Active' : 'Inactive'}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-stone-600">No products are assigned to this room.</p>}
          <RoomPagination meta={products?.meta} onPage={setPage} label="Assigned product pages" />
        </section>
      </div>
    </RoomDialog>
  );
}
