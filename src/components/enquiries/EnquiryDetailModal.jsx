import { ArrowRight, Inbox, Info, Loader2, LockKeyhole, MessageSquare, RotateCw } from 'lucide-react';
import RoomDialog from '../../pages/rooms/RoomDialog.jsx';
import Button from '../ui/Button.jsx';
import LoadingIndicator from '../ui/LoadingIndicator.jsx';
import { ListError } from '../ui/ListControls.jsx';
import EnquiryStatusButton, { EnquiryStatusBadge } from './EnquiryStatusButton.jsx';
import { ENQUIRY_STATUS_CONFIG } from '../../constants.js';

const stages = Object.entries(ENQUIRY_STATUS_CONFIG);

function ActivityTimeline({ enquiry, formatDate }) {
  return (
    <section aria-labelledby="enquiry-activity-title">
      <h3 id="enquiry-activity-title" className="font-heading text-base font-semibold text-stone-900">Activity</h3>
      <ol className="relative mt-4 space-y-5 before:absolute before:inset-y-3 before:left-3.5 before:border-l before:border-stone-200">
        {[...enquiry.statusHistory].reverse().map((change, index) => (
          <li key={`${change.changedAt}-${index}`} className="relative flex items-start gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full border border-stone-200 bg-white text-stone-500">
              <RotateCw className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <EnquiryStatusBadge status={change.previousStatus} />
                <ArrowRight className="size-3.5 text-stone-400" aria-label="changed to" />
                <EnquiryStatusBadge status={change.newStatus} />
              </div>
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs leading-relaxed text-stone-600">
                <time dateTime={change.changedAt}>{formatDate(change.changedAt)}</time>
                {change.adminEmail && <span className="[overflow-wrap:anywhere]">{change.adminEmail}</span>}
              </p>
            </div>
          </li>
        ))}
        <li className="relative flex items-start gap-3">
          <span className="grid size-7 shrink-0 place-items-center rounded-full border border-stone-200 bg-stone-50 text-stone-600">
            <Inbox className="size-3.5" aria-hidden="true" />
          </span>
          <div className="space-y-1 pt-0.5">
            <p className="text-sm font-medium text-stone-900">Enquiry received</p>
            <time dateTime={enquiry.createdAt} className="block text-xs text-stone-600">{formatDate(enquiry.createdAt)}</time>
          </div>
        </li>
      </ol>
    </section>
  );
}

export default function EnquiryDetailModal({
  enquiry, error, loading, onRetry, onClose, onStatusChange, saving, subjectLabel, formatDate, notification,
}) {
  return (
    <RoomDialog
      title="Enquiry Details"
      subtitle={enquiry?.enquiryNumber}
      icon={Inbox}
      headerAside={enquiry && <div className="shrink-0 self-center"><EnquiryStatusBadge status={enquiry.status} /></div>}
      appearance="max-w-[52rem] rounded-xl shadow-lg"
      animated
      busy={saving}
      onClose={onClose}
      footer={(closeDialog) => (
        <div className="flex w-full items-center justify-between gap-3 py-1">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-stone-500">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Internal use only
          </span>
          <Button variant="primary" size="sm" onClick={closeDialog} disabled={saving}>Close</Button>
        </div>
      )}
    >
      <div className="space-y-6 py-2">
        {loading && <LoadingIndicator message="Loading enquiry…" />}
        {error && !enquiry && <ListError message={error} onRetry={onRetry} />}
        {enquiry && (
          <>
            <section aria-labelledby="enquiry-customer-title" className="rounded-lg border border-stone-200 p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 id="enquiry-customer-title" className="font-heading text-base font-semibold text-stone-900">Customer information</h3>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-stone-100 px-2 py-1 text-xs font-medium text-stone-600">
                  <LockKeyhole className="size-3" aria-hidden="true" /> Read-only
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm sm:gap-x-8">
                {[
                  ['Customer name', enquiry.name],
                  ['Email address', enquiry.email],
                  ['Mobile number', enquiry.mobileNumber || 'Not provided'],
                  ['Location', enquiry.location || 'Not provided'],
                  ['Enquiry type', subjectLabel(enquiry.subject)],
                  ['Received date', <time dateTime={enquiry.createdAt}>{formatDate(enquiry.createdAt)}</time>],
                  ['Last updated', <time dateTime={enquiry.updatedAt}>{formatDate(enquiry.updatedAt)}</time>],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-xs text-stone-500">{label}</dt>
                    <dd className="mt-1 font-medium text-stone-900 [overflow-wrap:anywhere]">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="enquiry-message-title">
              <h3 id="enquiry-message-title" className="mb-3 flex items-center gap-2 font-heading text-base font-semibold text-stone-900">
                <MessageSquare className="size-4 text-stone-500" aria-hidden="true" />
                Customer message
              </h3>
              <p className="whitespace-pre-wrap rounded-lg border border-stone-200 bg-stone-50 px-4 py-4 text-sm leading-relaxed text-stone-800 [overflow-wrap:anywhere] sm:px-5">
                {enquiry.message}
              </p>
            </section>

            <section aria-labelledby="enquiry-management-title" className="space-y-4 rounded-lg border border-stone-200 bg-brand-primary-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 id="enquiry-management-title" className="font-heading text-base font-semibold text-stone-900">Ticket Management</h3>
                  <p className="mt-1 text-sm text-stone-600">Update the status as you work through this enquiry.</p>
                </div>
                <EnquiryStatusBadge status={enquiry.status} />
              </div>

              <ol aria-label="Ticket progress" className="grid grid-cols-3 gap-2 border-y border-stone-200 py-3 sm:gap-4">
                {stages.map(([status, config]) => {
                  const current = enquiry.status === status;
                  return (
                    <li key={status} aria-current={current ? 'step' : undefined} className="min-w-0 text-xs">
                      <span aria-hidden="true" className={`mb-2 block h-1 rounded-full border ${current ? config.badgeClass : 'border-stone-200 bg-stone-200'}`} />
                      <span className={current ? 'font-semibold text-stone-900' : 'text-stone-600'}>{config.label}</span>
                    </li>
                  );
                })}
              </ol>

              {error && <ListError message={error} />}
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-56 max-w-full">
                  <EnquiryStatusButton value={enquiry.status} onChange={onStatusChange} disabled={saving} />
                </div>
                {saving && (
                  <span role="status" className="inline-flex items-center gap-1.5 text-xs text-stone-600">
                    <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" /> Updating status…
                  </span>
                )}
              </div>
              <p className="flex items-start gap-2 text-xs leading-relaxed text-stone-600">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                Status updates are internal. No customer notifications are sent.
              </p>
            </section>

            <ActivityTimeline enquiry={enquiry} formatDate={formatDate} />
          </>
        )}
      </div>
      {notification}
    </RoomDialog>
  );
}
