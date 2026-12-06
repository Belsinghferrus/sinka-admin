import { useEffect, useRef, useState } from 'react';
import { Armchair, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import CustomDropdown from '../../components/ui/CustomDropdown.jsx';
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx';
import roomService from '../../services/room.service.js';
import RoomDetailsModal from './RoomDetailsModal.jsx';
import RoomDialog from './RoomDialog.jsx';
import RoomFormModal from './RoomFormModal.jsx';
import { RoomError, RoomImage, RoomPagination } from './RoomListControls.jsx';

const statuses = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

function DeleteRoomDialog({ room, onClose, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const pending = useRef(false);

  async function change(deactivate = false) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      if (deactivate) await roomService.setActive(room._id, false);
      else await roomService.remove(room._id);
      onChanged(deactivate ? 'Room deactivated.' : 'Room deleted.');
    } catch (err) {
      setError({ message: err.message || 'Could not update this room.', inUse: err.code === 'ROOM_IN_USE' });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <RoomDialog title="Delete Room" icon={Trash2} compact busy={busy} onClose={onClose} footer={<>
      <Button variant="outline" disabled={busy} data-initial-focus onClick={onClose}>{error?.inUse ? 'Close' : 'Cancel'}</Button>
      {error?.inUse ? room.isActive && (
        <Button onClick={() => change(true)} isLoading={busy}>Deactivate Room</Button>
      ) : <Button variant="danger" isLoading={busy} onClick={() => change()}>Delete Room</Button>}
    </>}>
      <div className="space-y-3">
        <p className="break-words text-sm text-stone-700">Permanently delete <strong>{room.name}</strong>?</p>
        {error && <RoomError message={error.message} />}
      </div>
    </RoomDialog>
  );
}

export default function RoomsPage() {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ search: '', status: 'all', page: 1 });
  const [result, setResult] = useState(null);
  const [counts, setCounts] = useState({});
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [modal, setModal] = useState(null);
  const { status } = filters;
  const queryPending = search.trim() !== filters.search;
  const refresh = () => setRevision((value) => value + 1);
  const close = () => setModal(null);

  useEffect(() => {
    const query = search.trim();
    const timeout = setTimeout(() => {
      setFilters((current) => current.search === query ? current : { ...current, search: query, page: 1 });
    }, 250);
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const request = new AbortController();
    setResult(null);
    setCounts({});
    setError('');
    roomService.list({ ...filters, limit: 10 }, request.signal).then((data) => {
      if (request.signal.aborted) return;
      if (filters.page > data.meta.totalPages) {
        setFilters((current) => ({ ...current, page: data.meta.totalPages }));
        return;
      }
      setResult(data);
      for (const room of data.rooms) {
        roomService.countProducts(room._id, request.signal).then((count) => {
          if (!request.signal.aborted) setCounts((current) => ({ ...current, [room._id]: count.total }));
        }).catch(() => {
          if (!request.signal.aborted) setCounts((current) => ({ ...current, [room._id]: null }));
        });
      }
    }).catch((err) => {
      if (!request.signal.aborted) setError(err.message || 'Could not load rooms.');
    });
    return () => request.abort();
  }, [filters, revision]);

  function complete(message) {
    setFeedback(message);
    close();
    refresh();
  }

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-primary-surface-hover text-brand-primary"><Armchair className="size-5" aria-hidden="true" /></span>
            <h1 className="text-xl font-semibold sm:text-2xl">Rooms</h1>
          </div>
          <p className="mt-1 text-sm text-stone-600">Manage room-based product discovery.</p>
        </div>
        <Button icon={Plus} onClick={() => setModal({ type: 'form' })}>Add Room</Button>
      </header>

      {feedback && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{feedback}</p>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            type="search" aria-label="Search rooms" placeholder="Search rooms..."
            value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)}
            className="h-10 w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 text-sm focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          />
        </div>
        <CustomDropdown aria-label="Filter rooms by status" className="sm:w-44" options={statuses} value={status} onChange={(value) => setFilters({ search: search.trim(), status: value, page: 1 })} />
      </div>

      {queryPending || (!result && !error) ? <LoadingIndicator message="Loading rooms..." className="min-h-40 rounded-lg border border-stone-200 bg-white" /> : error ? (
        <RoomError message={error} onRetry={refresh} />
      ) : result.rooms.length ? (
        <section aria-label="Room results" className="min-w-0 overflow-hidden rounded-lg border border-stone-200 bg-white">
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Rooms table">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-stone-200 bg-surface-warm-alt text-xs font-semibold text-stone-700">
                <tr>
                  <th scope="col" className="px-4 py-3">Thumbnail</th>
                  <th scope="col" className="px-3 py-3">Room</th>
                  <th scope="col" className="px-3 py-3">Products</th>
                  <th scope="col" className="px-3 py-3">Display order</th>
                  <th scope="col" className="px-3 py-3">Homepage</th>
                  <th scope="col" className="px-3 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {result.rooms.map((room) => (
                  <tr key={room._id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3"><RoomImage src={room.thumbnail} className="size-12" /></td>
                    <th scope="row" className="max-w-56 break-words px-3 py-3 font-medium">
                      {room.name}
                      <span className="block text-xs font-normal text-stone-600">{room.slug}</span>
                    </th>
                    <td className="px-3 py-3 tabular-nums text-stone-700">
                      {counts[room._id] ?? (counts[room._id] === null ? <Button size="sm" variant="ghost" onClick={refresh} title="Retry product count">Unavailable</Button> : <span aria-label="Loading product count">…</span>)}
                    </td>
                    <td className="px-3 py-3 tabular-nums text-stone-700">{room.displayOrder}</td>
                    <td className="px-3 py-3 text-stone-700">{room.showOnHomepage ? 'Enabled' : 'Hidden'}</td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${room.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-700'}`}>{room.isActive ? 'Active' : 'Inactive'}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-0.5">
                        <Button size="sm" variant="ghost" aria-label={`View ${room.name}`} title="View room" onClick={() => setModal({ type: 'details', room })}><Eye className="size-4" aria-hidden="true" /></Button>
                        <Button size="sm" variant="ghost" aria-label={`Edit ${room.name}`} title="Edit room" onClick={() => setModal({ type: 'form', room })}><Pencil className="size-4" aria-hidden="true" /></Button>
                        <Button size="sm" variant="ghost" className="text-red-700 hover:bg-red-50 hover:text-red-800" aria-label={`Delete ${room.name}`} title="Delete room" onClick={() => setModal({ type: 'delete', room })}><Trash2 className="size-4" aria-hidden="true" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.meta.totalPages > 1 && <div className="border-t border-stone-200 px-4 py-3">
            <RoomPagination meta={result.meta} label="Room pages" onPage={(page) => setFilters((current) => ({ ...current, page }))} />
          </div>}
        </section>
      ) : <div className="grid min-h-40 place-content-center justify-items-center gap-2 rounded-lg border border-stone-200 bg-white p-5 text-sm text-stone-600">
        <Armchair className="size-6 text-stone-400" aria-hidden="true" />
        <p>{search.trim() || status !== 'all' ? 'No rooms match your filters.' : 'No rooms have been added yet.'}</p>
        {(search.trim() || status !== 'all') && <Button size="sm" variant="outline" onClick={() => { setSearch(''); setFilters({ search: '', status: 'all', page: 1 }); }}>Clear filters</Button>}
      </div>}

      {modal?.type === 'form' && <RoomFormModal room={modal.room} onClose={close} onSaved={() => complete(modal.room ? 'Room updated.' : 'Room created.')} />}
      {modal?.type === 'details' && <RoomDetailsModal selected={modal.room} onClose={close} onEdit={(room) => setModal({ type: 'form', room })} onStatusChanged={(room) => { setFeedback(room.isActive ? 'Room activated.' : 'Room deactivated.'); refresh(); }} />}
      {modal?.type === 'delete' && <DeleteRoomDialog room={modal.room} onClose={close} onChanged={complete} />}
    </div>
  );
}
