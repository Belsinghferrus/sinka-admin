import { useRef, useState } from 'react';
import { Armchair, Check, ChevronDown, ImagePlus, Loader2, Search } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { ALLOWED_BANNER_IMAGE_TYPES, MAX_BANNER_IMAGE_SIZE_BYTES } from '../../constants.js';
import roomService from '../../services/room.service.js';
import RoomDialog from './RoomDialog.jsx';

const focus = 'focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:outline-none';
const fieldStyle = 'w-full rounded-lg border border-stone-300 bg-white px-3 text-base text-stone-900 placeholder:text-stone-400 transition-colors focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 sm:text-sm';
const helpStyle = 'text-xs leading-relaxed text-stone-600';

function Field({ id, label, hint, children }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-stone-800">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className={helpStyle}>{hint}</p>}
    </div>
  );
}

function MediaField({ id, label, value, busy, disabled, onSelect, onRemove }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const unavailable = busy || disabled;

  async function selectFiles(files) {
    if (unavailable || !files.length) return;
    const file = files[0];
    if (files.length > 1) {
      setError('Choose one image at a time.');
    } else if (!ALLOWED_BANNER_IMAGE_TYPES.includes(file.type)) {
      setError('Choose a JPEG, PNG, WebP or AVIF image.');
    } else if (file.size > MAX_BANNER_IMAGE_SIZE_BYTES || file.size === 0) {
      setError(file.size === 0 ? 'This image is empty.' : 'Choose an image no larger than 8 MB.');
    } else {
      setError('');
      try {
        await onSelect(file);
      } catch (err) {
        setError(err.message || 'Failed to upload image.');
      }
    }
  }

  return (
    <div className="min-w-0 space-y-2">
      <p id={`${id}-label`} className="text-sm font-medium text-stone-800">{label}</p>
      <input
        ref={input}
        type="file"
        accept={ALLOWED_BANNER_IMAGE_TYPES.join(',')}
        aria-label={label}
        hidden
        disabled={unavailable}
        onChange={(event) => {
          selectFiles(event.currentTarget.files);
          event.currentTarget.value = '';
        }}
      />
      <div
        aria-busy={busy}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = unavailable ? 'none' : 'copy';
          if (!unavailable) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          selectFiles(event.dataTransfer.files);
        }}
        className={`rounded-lg border border-dashed text-center transition-colors ${dragging ? 'border-brand-primary bg-brand-primary-surface-hover' : 'border-stone-300 bg-surface-warm'}`}
      >
        {value ? (
          <div className="space-y-2 p-2">
            <img src={value} alt={`${label} preview`} className="h-24 w-full rounded-md bg-white object-contain" />
            <div className="flex flex-wrap justify-center gap-2">
              <Button size="sm" variant="outline" disabled={unavailable} aria-label={`Replace ${label.toLowerCase()}`} onClick={() => input.current.click()}>Replace</Button>
              <Button size="sm" variant="ghost" disabled={unavailable} aria-label={`Remove ${label.toLowerCase()}`} onClick={() => { setError(''); onRemove(); }}>Remove</Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={unavailable}
            aria-label={`Upload ${label.toLowerCase()}`}
            aria-describedby={`${id}-formats${error ? ` ${id}-error` : ''}`}
            onClick={() => input.current.click()}
            className={`flex min-h-28 w-full flex-col items-center justify-center gap-2 rounded-lg p-3 text-sm font-medium text-brand-primary enabled:hover:bg-brand-primary-surface-hover disabled:opacity-60 ${focus}`}
          >
            <ImagePlus className="size-5" aria-hidden="true" />
            <span>Click to upload <span className="font-normal text-stone-600">or drop an image</span></span>
          </button>
        )}
      </div>
      <p id={`${id}-formats`} className={helpStyle}>JPEG, PNG, WebP or AVIF. Up to 8 MB.</p>
      {busy && <p role="status" className="flex items-center gap-2 text-xs text-brand-primary"><Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> Uploading image...</p>}
      {error && <p id={`${id}-error`} role="alert" className="break-words text-xs text-red-700">{error}</p>}
    </div>
  );
}

function VisibilitySwitch({ id, label, hint, checked, onToggle }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-stone-200 bg-surface-warm-alt px-3 py-2.5">
      <div className="min-w-0 space-y-0.5">
        <label htmlFor={id} className="cursor-pointer text-sm font-medium text-stone-800">{label}</label>
        <p id={`${id}-hint`} className={helpStyle}>{hint}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={`${id}-hint`}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${checked ? 'bg-brand-primary' : 'bg-stone-400'} ${focus}`}
      >
        <span aria-hidden="true" className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

const defaults = {
  name: '', slug: '', description: '', shortLabel: '', thumbnail: '', bannerImage: '',
  displayOrder: 0, isActive: true, showOnHomepage: true, seoTitle: '', seoDescription: '',
};
const slugify = (name) => name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120).replace(/-$/, '');

export default function RoomFormModal({ room, onSaved, onClose }) {
  const [form, setForm] = useState(() => Object.fromEntries(
    Object.entries(defaults).map(([key, value]) => [key, room?.[key] ?? value])
  ));
  const [automaticSlug, setAutomaticSlug] = useState(!room);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState([]);
  const pending = useRef(false);
  const uploads = useRef(new Set());
  const busy = saving || uploading.length > 0;
  const title = room ? 'Edit Room' : 'Add Room';

  function clearFieldError(key) {
    setFieldErrors((current) => ({ ...current, [key]: undefined, ...(key === 'name' && automaticSlug ? { slug: undefined } : {}) }));
  }

  function update(key, value) {
    clearFieldError(key);
    setForm((current) => ({
      ...current, [key]: value,
      ...(key === 'name' && automaticSlug ? { slug: slugify(value) } : {}),
    }));
  }

  async function upload(field, file) {
    if (pending.current || uploads.current.has(field)) return;
    uploads.current.add(field);
    setUploading([...uploads.current]);
    try {
      update(field, await roomService.uploadImage(file));
    } finally {
      uploads.current.delete(field);
      setUploading([...uploads.current]);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (pending.current || uploads.current.size) return;
    const formElement = event.currentTarget;
    setError('');
    setFieldErrors({});
    const name = form.name.trim();
    const slug = form.slug.trim().toLowerCase();
    const displayOrder = Number(form.displayOrder);
    const errors = {};
    if (!name) errors.name = 'Enter a room name.';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.slug = 'Use only letters, numbers and single hyphens.';
    else if (slug === 'homepage') errors.slug = 'This slug is reserved.';
    if (!Number.isSafeInteger(displayOrder) || displayOrder < 0) errors.displayOrder = 'Enter a non-negative whole number.';
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      formElement.elements.namedItem(Object.keys(errors)[0])?.focus();
      return;
    }
    pending.current = true;
    setSaving(true);
    try {
      const saved = await roomService.save(room?._id, { ...form, name, slug, displayOrder });
      onSaved(saved);
    } catch (err) {
      if (Array.isArray(err.details)) {
        setFieldErrors(Object.fromEntries(err.details.map(({ path, message }) => [path, message])));
      } else if (err.details?.field) {
        setFieldErrors({ [err.details.field]: err.message });
      }
      setError(err.message || 'Failed to save room.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  function close() {
    if (!pending.current && !uploads.current.size) onClose();
  }

  function renderField(key, label, { placeholder, maxLength, rows, ...props } = {}) {
    const id = `room-field-${key}`;
    const Component = rows ? 'textarea' : 'input';
    return (
      <Field id={id} label={label}>
        <Component
          id={id}
          name={key}
          value={form[key]}
          placeholder={placeholder}
          rows={rows}
          maxLength={maxLength}
          aria-invalid={Boolean(fieldErrors[key])}
          aria-describedby={fieldErrors[key] ? `${id}-error` : undefined}
          className={`${fieldStyle} ${rows ? 'min-h-16 resize-y py-2.5' : 'h-11'} ${fieldErrors[key] ? 'border-red-500' : ''}`}
          onChange={(event) => {
            if (key === 'slug') setAutomaticSlug(false);
            update(key, event.target.value);
          }}
          {...props}
        />
        {fieldErrors[key] && <p id={`${id}-error`} role="alert" className="text-xs text-red-700">{fieldErrors[key]}</p>}
      </Field>
    );
  }

  return (
    <RoomDialog
      title={title}
      subtitle="Manage how shoppers discover products by room."
      icon={Armchair}
      busy={busy}
      onClose={close}
      onSubmit={submit}
      footer={<>
        <span className="mr-auto w-full text-xs text-stone-600 sm:w-auto">* Required fields</span>
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          <Button variant="outline" disabled={busy} onClick={close}>Cancel</Button>
          <Button type="submit" icon={Check} disabled={busy} isLoading={saving}>{saving ? 'Saving...' : room ? 'Save Changes' : 'Create Room'}</Button>
        </div>
      </>}
    >
      {error && <p role="alert" className="mb-4 break-words rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        <section className="space-y-3" aria-labelledby="room-details-fields">
          <h3 id="room-details-fields" className="text-sm font-semibold">Room details</h3>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {renderField('name', 'Room name *', { placeholder: 'e.g. Living Room', required: true, maxLength: 100, 'data-initial-focus': true })}
            {renderField('slug', 'URL slug *', { placeholder: 'living-room', required: true, maxLength: 120 })}
            {renderField('shortLabel', 'Short label', { placeholder: 'e.g. Sofas & Tables', maxLength: 80 })}
            {renderField('description', 'Description', { placeholder: 'Describe this room for shoppers.', rows: 2, maxLength: 2000 })}
          </div>
        </section>
        <section className="space-y-3 border-t border-stone-200 pt-4" aria-labelledby="room-media-fields">
          <h3 id="room-media-fields" className="text-sm font-semibold">Room media</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {[['thumbnail', 'Thumbnail'], ['bannerImage', 'Banner image']].map(([field, label]) => (
              <div key={field} className="min-w-0">
                <MediaField id={`room-${field}`} label={label} value={form[field]} busy={uploading.includes(field)} disabled={saving} onSelect={(file) => upload(field, file)} onRemove={() => update(field, '')} />
                {fieldErrors[field] && <p role="alert" className="mt-1 text-xs text-red-700">{fieldErrors[field]}</p>}
              </div>
            ))}
          </div>
        </section>
        <section className="space-y-3 border-t border-stone-200 pt-4" aria-labelledby="room-display-fields">
          <h3 id="room-display-fields" className="text-sm font-semibold">Display and visibility</h3>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            <div className="space-y-1.5">
              {renderField('displayOrder', 'Display order', { type: 'number', min: 0, step: 1, 'aria-label': 'Display order' })}
              <p className={helpStyle}>Lower numbers appear first.</p>
            </div>
            <div className="space-y-2">
              <VisibilitySwitch id="room-active" label="Active" hint="Make this room available on the storefront." checked={form.isActive} onToggle={() => update('isActive', !form.isActive)} />
              <VisibilitySwitch id="room-homepage" label="Show on homepage" hint="Include the room in the homepage collection when active." checked={form.showOnHomepage} onToggle={() => update('showOnHomepage', !form.showOnHomepage)} />
            </div>
          </div>
        </section>
        <details className="group rounded-lg border border-stone-200" open={fieldErrors.seoTitle || fieldErrors.seoDescription ? true : undefined}>
          <summary className={`flex cursor-pointer list-none items-center gap-2.5 rounded-lg bg-surface-warm-alt px-3 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden ${focus}`}>
            <Search className="size-4 shrink-0 text-brand-primary" aria-hidden="true" />
            <span className="flex-1">Search engine optimization</span>
            <ChevronDown className="size-4 shrink-0 text-stone-500 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-3 border-t border-stone-200 p-3">
            {renderField('seoTitle', 'SEO title', { maxLength: 160 })}
            {renderField('seoDescription', 'SEO description', { rows: 2, maxLength: 320 })}
          </div>
        </details>
      </fieldset>
    </RoomDialog>
  );
}
