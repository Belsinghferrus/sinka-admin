import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, FolderPlus, ImagePlus, Loader2, Search, X } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import CustomDropdown from '../../components/ui/CustomDropdown.jsx';
import { ALLOWED_IMAGE_TYPES, MAX_PRODUCT_IMAGE_SIZE_BYTES } from '../../constants.js';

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
    } else if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Choose a JPEG, PNG, WebP or AVIF image.');
    } else if (file.size > MAX_PRODUCT_IMAGE_SIZE_BYTES || file.size === 0) {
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
        accept={ALLOWED_IMAGE_TYPES.join(',')}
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

export default function CategoryFormModal({
  categories, editing, parentId, form, setForm, slugify, saving, error, onSubmit, onUpload, onClose,
}) {
  const dialogRef = useRef(null);
  const nameInput = useRef(null);
  const errorRef = useRef(null);
  const submitPending = useRef(false);
  const uploads = useRef(new Set());
  const [uploading, setUploading] = useState([]);
  const [nameError, setNameError] = useState('');
  const busy = saving || uploading.length > 0;
  const kind = parentId ? 'Subcategory' : 'Category';
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateSeo = (key, value) => setForm((current) => ({ ...current, seo: { ...current.seo, [key]: value } }));

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    dialog.showModal();
    nameInput.current.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  function close() {
    if (!submitPending.current && !uploads.current.size) onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (submitPending.current || uploads.current.size) return;
    if (!form.name.trim()) {
      setNameError('Enter a category name.');
      nameInput.current.focus();
      return;
    }
    submitPending.current = true;
    try {
      await onSubmit(event);
    } finally {
      submitPending.current = false;
    }
  }

  async function upload(file, field) {
    if (submitPending.current || uploads.current.has(field)) return;
    uploads.current.add(field);
    setUploading([...uploads.current]);
    try {
      await onUpload(file, field);
    } finally {
      uploads.current.delete(field);
      setUploading([...uploads.current]);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="category-modal-title"
      aria-describedby="category-modal-subtitle"
      onCancel={(event) => { event.preventDefault(); close(); }}
      className="fixed inset-0 m-auto w-[calc(100%-1.5rem)] max-w-[54rem] max-h-[90vh] max-h-[90dvh] overflow-hidden rounded-2xl border border-stone-200 bg-white p-0 text-stone-900 shadow-2xl backdrop:bg-stone-950/40 backdrop:backdrop-blur-[2px]"
    >
      <form onSubmit={submit} className="flex max-h-[calc(90vh-2px)] max-h-[calc(90dvh-2px)] min-w-0 flex-col">
        <header className="flex shrink-0 items-start gap-3 border-b border-stone-200 px-4 py-4 sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-primary-surface-hover text-brand-primary">
            <FolderPlus className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="category-modal-title" className="text-lg font-semibold leading-tight sm:text-xl">{editing ? 'Edit' : 'Add'} {kind}</h2>
            <p id="category-modal-subtitle" className="mt-1 text-sm text-stone-600">Create and organize your product catalogue.</p>
          </div>
          <Button variant="ghost" size="sm" disabled={busy} aria-label="Close category form" onClick={close}>
            <X className="size-5" aria-hidden="true" />
          </Button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          {error && <p ref={errorRef} tabIndex={-1} role="alert" className="mb-4 break-words rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <fieldset disabled={saving} className="min-w-0 space-y-5">
            <section aria-labelledby="category-details-heading" className="space-y-3">
              <h3 id="category-details-heading" className="text-sm font-semibold">Category details</h3>
              {parentId && (
                <CustomDropdown
                  id="category-parent"
                  label="Parent category"
                  value={parentId}
                  options={categories.map((category) => ({ value: category._id || category.id, label: category.name }))}
                  placeholder="Parent category"
                  disabled
                />
              )}
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                <Field id="category-name" label={<>Category name <span aria-hidden="true">*</span></>}>
                  <input
                    ref={nameInput}
                    id="category-name"
                    required
                    value={form.name}
                    placeholder="e.g. Living room furniture"
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? 'category-name-error' : undefined}
                    onChange={(event) => {
                      const name = event.target.value;
                      setNameError('');
                      setForm((current) => ({ ...current, name, slug: editing ? current.slug : slugify(name) }));
                    }}
                    className={`${fieldStyle} h-11 ${nameError ? 'border-red-500' : ''}`}
                  />
                  {nameError && <p id="category-name-error" role="alert" className="text-xs text-red-700">{nameError}</p>}
                </Field>
                <Field id="category-slug" label="URL slug" hint="Used in the category’s storefront URL.">
                  <input id="category-slug" value={form.slug} placeholder="living-room-furniture" aria-describedby="category-slug-hint" onChange={(event) => update('slug', slugify(event.target.value))} className={`${fieldStyle} h-11`} />
                </Field>
              </div>
              <Field id="category-description" label="Description">
                <textarea id="category-description" value={form.description} placeholder="Describe the products shoppers will find here." rows={2} onChange={(event) => update('description', event.target.value)} className={`${fieldStyle} min-h-16 resize-y py-2.5`} />
              </Field>
            </section>

            <section aria-labelledby="category-media-heading" className="space-y-3 border-t border-stone-200 pt-4">
              <h3 id="category-media-heading" className="text-sm font-semibold">Category media</h3>
              <div className={`grid gap-4 ${parentId ? '' : 'sm:grid-cols-2'}`}>
                {(parentId ? [['thumbnail', 'Thumbnail']] : [['thumbnail', 'Thumbnail'], ['bannerImage', 'Banner image']]).map(([field, label]) => (
                  <MediaField key={field} id={`category-${field}`} label={label} value={form[field]} disabled={saving} busy={uploading.includes(field)} onSelect={(file) => upload(file, field)} onRemove={() => update(field, '')} />
                ))}
              </div>
            </section>

            <section aria-labelledby="category-display-heading" className="space-y-3 border-t border-stone-200 pt-4">
              <h3 id="category-display-heading" className="text-sm font-semibold">Display and visibility</h3>
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                <Field id="category-order" label="Display order" hint="Lower numbers appear first.">
                  <input id="category-order" type="number" min="0" value={form.displayOrder} aria-describedby="category-order-hint" onChange={(event) => update('displayOrder', event.target.value)} className={`${fieldStyle} h-11`} />
                </Field>
                <div className="space-y-2">
                  <VisibilitySwitch id="category-active" label="Active" hint="Make this category available on the storefront." checked={form.isActive} onToggle={() => update('isActive', !form.isActive)} />
                  {!parentId && <VisibilitySwitch id="category-navigation" label="Show in navigation" hint="List this category in the storefront menu." checked={form.showInNavigation} onToggle={() => update('showInNavigation', !form.showInNavigation)} />}
                </div>
              </div>
            </section>

            {!parentId && (
              <details className="group rounded-lg border border-stone-200">
                <summary className={`flex cursor-pointer list-none items-center gap-2.5 rounded-lg bg-surface-warm-alt px-3 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden ${focus}`}>
                  <Search className="size-4 shrink-0 text-brand-primary" aria-hidden="true" />
                  <span className="flex-1">Search engine optimization</span>
                  <ChevronDown className="size-4 shrink-0 text-stone-500 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <div className="space-y-3 border-t border-stone-200 p-3">
                  <Field id="category-seo-title" label="SEO title">
                    <input id="category-seo-title" value={form.seo.title ?? ''} placeholder="Title for search results" onChange={(event) => updateSeo('title', event.target.value)} className={`${fieldStyle} h-11`} />
                  </Field>
                  <Field id="category-seo-description" label="SEO description">
                    <textarea id="category-seo-description" value={form.seo.description ?? ''} placeholder="Short summary for search results" rows={2} onChange={(event) => updateSeo('description', event.target.value)} className={`${fieldStyle} min-h-16 resize-y py-2.5`} />
                  </Field>
                </div>
              </details>
            )}
          </fieldset>
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-white px-4 py-3 sm:px-6">
          <p className={helpStyle}>* Required field</p>
          <div className="ml-auto flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={close}>Cancel</Button>
            <Button type="submit" className="min-h-11" isLoading={saving} disabled={busy} icon={Check}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : `Create ${kind}`}
            </Button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
