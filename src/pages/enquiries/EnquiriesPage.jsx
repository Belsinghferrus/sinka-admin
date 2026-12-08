import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, Inbox, X } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import FilterToolbar from '../../components/ui/FilterToolbar.jsx';
import useDebouncedSearch from '../../hooks/useDebouncedSearch.js';
import useListQuery from '../../hooks/useListQuery.js';
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx';
import { ListError, Pagination } from '../../components/ui/ListControls.jsx';
import { EnquiryStatusBadge } from '../../components/enquiries/EnquiryStatusButton.jsx';
import EnquiryDetailModal from '../../components/enquiries/EnquiryDetailModal.jsx';
import ReviewConfirmationModal from '../../components/reviews/ReviewConfirmationModal.jsx';
import { ENQUIRY_STATUS_CONFIG, ENQUIRY_SUBJECT_OPTIONS } from '../../constants.js';
import { getEnquiry, getEnquiryStats, listEnquiries, updateEnquiryStatus } from '../../services/enquiry.service.js';

const defaults = { status: '', subject: '', sort: 'newest' };
const statusOptions = [
  { value: '', label: 'All statuses' },
  ...Object.entries(ENQUIRY_STATUS_CONFIG).map(([value, { label }]) => ({ value, label })),
];
const subjectOptions = [{ value: '', label: 'All enquiry types' }, ...ENQUIRY_SUBJECT_OPTIONS];
const sortOptions = [{ value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }];
const columns = ['Enquiry ID', 'Customer Name', 'Email Address', 'Mobile Number', 'Location', 'Subject / Enquiry Type', 'Received Date', 'Status', 'Actions'];
const summaryCards = [
  ['total', 'Total Enquiries'],
  ...Object.entries(ENQUIRY_STATUS_CONFIG).map(([key, { label }]) => [key, label]),
];
const dateTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const formatDate = (value) => dateTime.format(new Date(value));
const subjectLabel = (value) => ENQUIRY_SUBJECT_OPTIONS.find((entry) => entry.value === value)?.label ?? value;

export default function EnquiriesPage() {
  const { search, setSearch, query, flushSearch } = useDebouncedSearch();
  const [filters, setFilters] = useState(defaults);
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [statsRevision, setStatsRevision] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState(null);
  const [detailRefresh, setDetailRefresh] = useState(0);
  const [confirmClose, setConfirmClose] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const statusRequest = useRef(false);

  const { status, subject, sort } = filters;
  const load = useCallback((page, signal) => listEnquiries({
    page, sort, search: query || undefined, status: status || undefined, subject: subject || undefined,
  }, signal), [query, status, subject, sort]);
  const { data: list, setData: setList, error: listError, pending, initialLoading: loading, setPage, refresh } = useListQuery(load);
  const reload = () => { refresh(); setStatsRevision((current) => current + 1); };

  useEffect(() => {
    const request = new AbortController();
    setStatsError(null);
    getEnquiryStats(request.signal)
      .then((result) => { if (!request.signal.aborted) setStats(result); })
      .catch((error) => { if (!request.signal.aborted) setStatsError(error.message); });
    return () => request.abort();
  }, [statsRevision]);

  useEffect(() => {
    if (!selectedId) return;
    const request = new AbortController();
    getEnquiry(selectedId, request.signal)
      .then((result) => { if (!request.signal.aborted) setDetail(result); })
      .catch((error) => { if (!request.signal.aborted) setDetailError(error.message); });
    return () => request.abort();
  }, [selectedId, detailRefresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function applyFilter(next) {
    setFilters((current) => ({ ...current, ...next }));
  }

  function openDetail(id) {
    setDetail(null);
    setDetailError(null);
    setSelectedId(id);
  }

  async function saveStatus(status) {
    if (!detail || statusRequest.current || status === detail.status) return;

    statusRequest.current = true;
    setSaving(true);
    setDetailError(null);
    try {
      const updated = await updateEnquiryStatus(detail._id, status);
      setDetail(updated);
      setList((current) => current && ({
        ...current,
        enquiries: current.enquiries.map((entry) => entry._id === updated._id ? { ...entry, status: updated.status } : entry),
      }));
      reload();
      setNotice(`${updated.enquiryNumber} updated to ${ENQUIRY_STATUS_CONFIG[updated.status].label}.`);
    } catch (error) {
      setDetailError(error.message || 'The enquiry status could not be updated.');
    } finally {
      setConfirmClose(false);
      setSaving(false);
      statusRequest.current = false;
    }
  }

  function changeStatus(status) {
    if (status === 'TICKET_CLOSED') setConfirmClose(true);
    else void saveStatus(status);
  }

  const hasFilters = Boolean(search.trim() || status || subject || sort !== defaults.sort);

  const notification = notice && (
    <div role="status" className="fixed bottom-4 right-4 z-[110] flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-lg border border-emerald-200 bg-white px-4 py-3 text-sm text-stone-900 shadow-lg">
      <CheckCircle2 className="size-4 shrink-0 text-emerald-700" aria-hidden="true" />
      {notice}
      <button type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)} className="rounded p-1 text-stone-500 hover:bg-stone-100">
        <X className="size-4" />
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-heading text-2xl font-semibold text-stone-900">Customer Enquiries</h1>
        <p className="mt-1 text-sm text-stone-500">Manage and track customer enquiries received through the storefront.</p>
      </header>

      {statsError && <ListError message={statsError} onRetry={reload} />}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Enquiry statistics">
        {summaryCards.map(([key, label]) => (
          <div key={key} className="rounded-lg border border-stone-200 bg-white p-4 shadow-2xs">
            <dt className="text-sm font-medium text-stone-600">{label}</dt>
            <dd className="mt-1 text-xl font-semibold text-stone-900">{stats ? stats[key] : '—'}</dd>
          </div>
        ))}
      </dl>

      <FilterToolbar
        search={{ label: 'Search enquiries', placeholder: 'Search name, email, mobile, location, reference or type', value: search, onChange: setSearch, onApply: flushSearch, maxLength: 120 }}
        filters={[
          { label: 'Filter by status', value: status, options: statusOptions, onChange: (value) => applyFilter({ status: value }) },
          { label: 'Filter by enquiry type', value: subject, options: subjectOptions, onChange: (value) => applyFilter({ subject: value }) },
        ]}
        sort={{ label: 'Sort enquiries', value: sort, options: sortOptions, onChange: (value) => applyFilter({ sort: value }) }}
        count={list?.meta.total}
        pending={pending}
        canReset={hasFilters}
        onReset={() => { setSearch(''); setFilters(defaults); setPage(1); }}
      />

      <section aria-label="Enquiries list" aria-busy={pending} className="overflow-hidden rounded-lg border border-stone-200 bg-white">
        {listError && <div className="p-4"><ListError message={listError.message || 'Unable to load enquiries.'} onRetry={refresh} /></div>}
        {loading ? <LoadingIndicator message="Loading enquiries…" /> :
          !list?.enquiries.length ? !listError && (
            <div className="grid justify-items-center gap-2 px-4 py-12 text-sm text-stone-600">
              <Inbox className="size-6 text-stone-400" aria-hidden="true" />
              <p>{hasFilters ? 'No enquiries match the current filters.' : 'No enquiries have been received yet.'}</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-stone-200 text-left text-sm">
                  <thead className="bg-stone-50 text-xs text-stone-600">
                    <tr>{columns.map((column) => <th key={column} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{column}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {list.enquiries.map((enquiry) => (
                      <tr key={enquiry._id} className="hover:bg-stone-50">
                        <th scope="row" className="whitespace-nowrap px-4 py-3 font-medium text-stone-900">{enquiry.enquiryNumber}</th>
                        <td className="max-w-40 truncate px-4 py-3" title={enquiry.name}>{enquiry.name}</td>
                        <td className="max-w-48 truncate px-4 py-3" title={enquiry.email}>{enquiry.email}</td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums">{enquiry.mobileNumber || 'Not provided'}</td>
                        <td className="max-w-40 truncate px-4 py-3" title={enquiry.location}>{enquiry.location || 'Not provided'}</td>
                        <td className="max-w-52 truncate px-4 py-3" title={subjectLabel(enquiry.subject)}>{subjectLabel(enquiry.subject)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-stone-600">{formatDate(enquiry.createdAt)}</td>
                        <td className="px-4 py-3"><EnquiryStatusBadge status={enquiry.status} /></td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant="ghost"
                            title="View details"
                            aria-label={`View details for ${enquiry.enquiryNumber}`}
                            onClick={() => openDetail(enquiry._id)}
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {list.meta.totalPages > 1 && (
                <div className="border-t border-stone-200 bg-stone-50 px-4 py-3">
                  <Pagination meta={list.meta} label="Enquiry pages" onPage={setPage} pending={pending} />
                </div>
              )}
            </>
          )}
      </section>

      {selectedId && !confirmClose && (
        <EnquiryDetailModal enquiry={detail} loading={!detail && !detailError} error={detailError}
          onRetry={() => { setDetailError(null); setDetailRefresh((current) => current + 1); }}
          onClose={() => setSelectedId(null)} onStatusChange={changeStatus} saving={saving}
          subjectLabel={subjectLabel} formatDate={formatDate} notification={notification}
        />
      )}
      {confirmClose && (
        <ReviewConfirmationModal
          isOpen
          confirmation={{
            title: 'Close enquiry ticket',
            message: `Close ${detail.enquiryNumber}? The ticket can be reopened later.`,
            confirmLabel: 'Close ticket',
          }}
          onClose={() => setConfirmClose(false)}
          onConfirm={() => saveStatus('TICKET_CLOSED')}
          isProcessing={saving}
        />
      )}
      {(!selectedId || confirmClose) && notification}
    </div>
  );
}
