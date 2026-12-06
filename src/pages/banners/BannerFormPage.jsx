import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Image as ImageIcon,
  ArrowLeft,
  Save,
  AlertCircle,
  Layers,
  CheckCircle2,
  Clock,
  Loader2,
  Type,
  Info,
} from 'lucide-react';
import bannerService from '../../services/banner.service.js';
import Button from '../../components/ui/Button.jsx';
import LoadingIndicator from '../../components/ui/LoadingIndicator.jsx';
import { BannerImageUploader } from '../../components/banners/BannerImageUploader.jsx';
import BannerHeroPreview from '../../components/banners/BannerHeroPreview.jsx';
import { getBannerContent, HERO_FIELDS, isSafeBannerLink } from '../../components/banners/bannerContent.js';
import { ROUTES } from '../../constants.js';

/**
 * Format Date object or ISO string to `YYYY-MM-DDTHH:MM` for datetime-local inputs.
 */
function toDatetimeLocalValue(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Reusable accessible toggle switch. */
function ToggleSwitch({ checked, onChange, label, size = 'md' }) {
  const isLg = size === 'lg';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-1 ${
        isLg ? 'h-6 w-11' : 'h-5 w-9'
      } ${checked ? 'bg-brand-primary' : 'bg-stone-300'}`}
    >
      <span className="sr-only">{label}</span>
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
          isLg ? 'h-5 w-5' : 'h-4 w-4'
        } ${checked ? (isLg ? 'translate-x-5' : 'translate-x-4') : 'translate-x-0'}`}
      />
    </button>
  );
}

/** Compact card section with titled header. */
function SectionCard({ title, icon: Icon, children }) {
  return (
    <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
      <div className="flex items-center space-x-2 px-4 py-3 border-b border-stone-100 bg-stone-50/60">
        {Icon && (
          <span className="p-1 rounded-md bg-stone-100 text-brand-primary shrink-0">
            <Icon className="w-3.5 h-3.5" />
          </span>
        )}
        <h3 className="text-xs font-semibold text-stone-800 uppercase tracking-wide">{title}</h3>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

/** Toggle + collapsible input row for content elements. */
function ContentToggleRow({ label, description, checked, onToggle, children, error }) {
  return (
    <div className={`rounded-lg border transition-colors ${
      checked ? 'bg-amber-50/40 border-amber-200' : 'bg-stone-50/50 border-stone-200'
    }`}>
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="min-w-0 pr-3">
          <span className="text-xs font-semibold text-stone-900 block">{label}</span>
          {description && (
            <span className="text-[11px] text-stone-500 block mt-0.5 leading-snug">{description}</span>
          )}
        </div>
        <ToggleSwitch checked={checked} onChange={onToggle} label={`Toggle ${label}`} />
      </div>
      {checked && children && (
        <div className="px-3 pb-3 pt-1 border-t border-amber-200/50 animate-in fade-in duration-150">
          {children}
        </div>
      )}
      {!checked && error && <p className="px-3 pb-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function HeroTextField({ name, label, limit, placeholder, help, multiline, value, onChange, error }) {
  const Input = multiline ? 'textarea' : 'input';
  return (
    <div className="min-w-0">
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={name} className="text-xs font-semibold text-stone-700">{label}</label>
        <span aria-hidden="true" className="shrink-0 font-mono text-[10px] text-stone-500">{value.length}/{limit}</span>
      </div>
      <Input
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        maxLength={limit}
        rows={multiline ? 3 : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={(help || error) ? [help && name + '-help', error && name + '-error'].filter(Boolean).join(' ') : undefined}
        className={`w-full rounded-md border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 ${error ? 'border-red-500' : 'border-stone-300'}`}
      />
      {help && <p id={name + '-help'} className="mt-1 text-xs text-stone-500">{help}</p>}
      {error && <p id={name + '-error'} className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function HeroButtonFields({ buttonKey, title, button, onToggle, onChange, errors }) {
  return (
    <ContentToggleRow
      label={title}
      checked={button.isVisible}
      onToggle={onToggle}
      description="Hidden buttons keep their saved label and destination."
      error={errors[buttonKey + '.label'] || errors[buttonKey + '.link']}
    >
      <div className="grid gap-3 pt-3 sm:grid-cols-2">
        <HeroTextField name={buttonKey + '.label'} label="Button label" limit={50}
          placeholder={buttonKey === 'primaryButton' ? 'Explore the Collection' : 'Discover Our World'}
          value={button.label} onChange={onChange} error={errors[buttonKey + '.label']} />
        <HeroTextField name={buttonKey + '.link'} label="Destination URL" limit={500}
          placeholder={buttonKey === 'primaryButton' ? '/shop' : '/about'}
          help="Use a storefront path or an HTTP/HTTPS URL."
          value={button.link} onChange={onChange} error={errors[buttonKey + '.link']} />
      </div>
    </ContentToggleRow>
  );
}

/**
 * Sinka Admin — Create / Edit Homepage Banner
 *
 * Two-column professional CMS workspace:
 *   Left (~65%):  Banner configuration — Artwork, Text Overlay, Carousel Settings
 *   Right (~35%): Compact sticky live preview + configuration summary
 *
 * Artwork, publishing, and per-slide content are saved through the banner APIs.
 */
export function BannerFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  // ── Form State ──────────────────────────────────────────────────────────────
  const [formData, setFormData] = useState({
    image: '',
    imageKey: null,
    altText: '',
    ...getBannerContent(),
    sortOrder: 0,
    isActive: true,
    startDate: '',
    endDate: '',
  });

  const { showTextOverlay } = formData;

  const [isLoading, setIsLoading]     = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError]             = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // ── Load banner when editing ─────────────────────────────────────────────────
  useEffect(() => {
    if (!isEditing) return;
    let isMounted = true;

    async function loadBanner() {
      setIsLoading(true);
      setError(null);
      try {
        const banner = await bannerService.getBannerById(id);
        if (!banner) throw new Error('Homepage banner not found.');
        if (isMounted) {
          setFormData({
            image:     banner.image     || '',
            imageKey:  banner.imageKey  || null,
            altText:   banner.altText   || '',
            ...getBannerContent(banner),
            sortOrder: banner.sortOrder ?? 0,
            isActive:  Boolean(banner.isActive),
            startDate: toDatetimeLocalValue(banner.startDate),
            endDate:   toDatetimeLocalValue(banner.endDate),
          });
        }
      } catch (err) {
        if (isMounted) setError(err.message || 'Failed to load banner details.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadBanner();
    return () => { isMounted = false; };
  }, [id, isEditing]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const [key, property] = name.split('.');
    setFormData((prev) => property
      ? { ...prev, [key]: { ...prev[key], [property]: value } }
      : { ...prev, [key]: type === 'checkbox' ? checked : value });
    if (fieldErrors[name]) {
      setFieldErrors((prev) => { const c = { ...prev }; delete c[name]; return c; });
    }
  };

  const handleImageUploaded = ({ url, key }) => {
    setFormData((prev) => ({
      ...prev,
      image:    url  || '',
      imageKey: key  || null,
      altText:  prev.altText || prev.headingLine1,
    }));
    if (fieldErrors.image) {
      setFieldErrors((prev) => { const c = { ...prev }; delete c.image; return c; });
    }
  };

  const handleMasterOverlayToggle = (enable) => {
    setFormData((previous) => ({ ...previous, showTextOverlay: enable }));
    setFieldErrors({});
  };

  function toggleButton(key, isVisible) {
    setFormData((previous) => ({ ...previous, [key]: { ...previous[key], isVisible } }));
    setFieldErrors((previous) => {
      const next = { ...previous };
      delete next[key + '.label'];
      delete next[key + '.link'];
      return next;
    });
  }

  // ── Validation ───────────────────────────────────────────────────────────────
  const validate = () => {
    const errors = {};

    if (!formData.image || !formData.imageKey) {
      errors.image = 'A hero banner image is required. Please upload an image.';
    }

    for (const key of ['primaryButton', 'secondaryButton']) {
      const button = formData[key];
      if (button.isVisible && !button.label.trim()) errors[key + '.label'] = 'Enter a button label.';
      if ((button.isVisible || button.link.trim()) && !isSafeBannerLink(button.link)) {
        errors[key + '.link'] = 'Enter a storefront path starting with / or a valid HTTP/HTTPS URL.';
      }
    }

    if (formData.sortOrder === '' || isNaN(Number(formData.sortOrder)) || Number(formData.sortOrder) < 0) {
      errors.sortOrder = 'Sort order must be a non-negative number (0, 1, 2...).';
    }

    if (formData.startDate && formData.endDate) {
      if (new Date(formData.endDate) < new Date(formData.startDate)) {
        errors.endDate = 'End date cannot be earlier than start date.';
      }
    }

    return errors;
  };

  // ── Submit ────────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const payload = {
      image: formData.image.trim(),
      imageKey: formData.imageKey.trim(),
      altText: formData.altText.trim() || formData.headingLine1.trim(),
      ...getBannerContent(formData),
      sortOrder: Number(formData.sortOrder) || 0,
      isActive:  Boolean(formData.isActive),
      startDate: formData.startDate ? new Date(formData.startDate).toISOString() : null,
      endDate:   formData.endDate   ? new Date(formData.endDate).toISOString()   : null,
    };

    try {
      if (isEditing) {
        await bannerService.updateBanner(id, payload);
      } else {
        await bannerService.createBanner(payload);
      }
      navigate(ROUTES.BANNERS);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        `Failed to ${isEditing ? 'update' : 'create'} homepage banner.`;
      const details = err.response?.data?.error?.details;
      if (Array.isArray(details)) {
        setFieldErrors(Object.fromEntries(details.map(({ path, message: issue }) => [path, issue])));
      }
      setError(message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Loading ───────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="py-24 flex items-center justify-center">
        <LoadingIndicator size="lg" message="Loading banner details..." />
      </div>
    );
  }

  // ── Shared publish button props ───────────────────────────────────────────────
  const publishBtn = (
    <>
      {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
      <span>{isSubmitting ? 'Saving...' : isEditing ? 'Update Banner' : 'Publish Banner'}</span>
    </>
  );

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5 font-sans">

      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-stone-200">
        <div className="flex items-start space-x-3">
          <Link
            to={ROUTES.BANNERS}
            className="mt-0.5 p-1.5 text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-lg transition-colors shrink-0"
            title="Back to Banners"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center space-x-1.5 mb-0.5">
              <Link
                to={ROUTES.BANNERS}
                className="text-[11px] text-stone-400 hover:text-brand-primary transition-colors"
              >
                Banners
              </Link>
              <span className="text-[11px] text-stone-300">/</span>
              <span className="text-[11px] text-stone-500">
                {isEditing ? 'Edit Banner' : 'New Banner'}
              </span>
            </div>
            <h1 className="text-lg font-heading font-semibold text-stone-900 tracking-tight leading-tight">
              {isEditing ? 'Edit Homepage Banner' : 'Create Homepage Banner'}
            </h1>
            <p className="mt-0.5 text-xs text-stone-500">
              {isEditing
                ? 'Update artwork, text overlay, scheduling and visibility settings.'
                : 'Configure and publish a new hero slide for the Sinka storefront carousel.'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <Link to={ROUTES.BANNERS}>
            <Button variant="secondary" size="sm">Cancel</Button>
          </Link>
          <Button
            type="submit"
            form="banner-form"
            variant="primary"
            size="sm"
            disabled={isSubmitting}
            className="inline-flex items-center space-x-1.5 shadow-xs"
          >
            {publishBtn}
          </Button>
        </div>
      </div>

      {/* ── Global Error ─────────────────────────────────────────────────────── */}
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 flex items-start space-x-2 animate-in fade-in duration-150">
          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Could not save banner</p>
            <p className="text-xs text-red-700 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* ── Two-Column Workspace ─────────────────────────────────────────────── */}
      <form
        id="banner-form"
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] gap-5 items-start"
      >

        {/* ══════════════════════════════════════════════════════════════════════
            LEFT COLUMN — Configuration
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="space-y-4">

          {/* A. Banner Artwork */}
          <SectionCard title="Banner Artwork" icon={ImageIcon}>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-stone-700">
                    Artwork File <span className="text-red-500">*</span>
                  </label>
                  {!formData.image && (
                    <span className="text-[10px] text-stone-400 hidden sm:inline">
                      1920 × 700 px recommended · JPG / PNG / WebP · Max 8 MB
                    </span>
                  )}
                </div>
                <BannerImageUploader
                  value={formData.image}
                  imageKey={formData.imageKey}
                  onChange={handleImageUploaded}
                  disabled={isSubmitting}
                  error={fieldErrors.image}
                />
              </div>

              <div>
                <label htmlFor="altText" className="block text-xs font-semibold text-stone-700 mb-1">
                  Image Alt Text
                  <span className="ml-1 font-normal text-stone-400 text-[11px]">(Accessibility &amp; SEO)</span>
                </label>
                <input
                  type="text"
                  id="altText"
                  name="altText"
                  value={formData.altText}
                  onChange={handleInputChange}
                  maxLength={200}
                  placeholder="e.g. Minimalist living room with solid teak lounge chair and neutral tones"
                  className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary text-stone-900 placeholder:text-stone-400"
                />
                <p className="mt-1 text-[10px] text-stone-400">
                  Defaults to headline text or &ldquo;Promotional Banner&rdquo; if blank.
                </p>
              </div>
            </div>
          </SectionCard>

          {/* B. Storefront Text Overlay */}
          <SectionCard title="Storefront Text Overlay" icon={Type}>
            <div className="space-y-3">

              {/* Master toggle */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-stone-50 border border-stone-200">
                <div className="flex items-start space-x-2 min-w-0 pr-3">
                  <Info className="w-4 h-4 text-stone-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-stone-900 block">
                      {showTextOverlay ? 'Text overlay enabled' : 'Pure image banner (no text overlay)'}
                    </span>
                    <span className="text-[11px] text-stone-500 leading-snug block">
                      {showTextOverlay
                        ? 'Configure this banner\'s headings and buttons below.'
                        : 'Only the image and carousel indicators appear. Saved content is kept.'}
                    </span>
                  </div>
                </div>
                <ToggleSwitch
                  checked={showTextOverlay}
                  onChange={handleMasterOverlayToggle}
                  label="Toggle text overlay"
                  size="lg"
                />
              </div>

              <div className="space-y-4">
                <fieldset className="space-y-3">
                  <legend className="mb-2 text-xs font-semibold text-stone-900">Hero content</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {HERO_FIELDS.map((field) => (
                      <div key={field.name} className={field.multiline ? 'sm:col-span-2' : ''}>
                        <HeroTextField {...field} value={formData[field.name]} onChange={handleInputChange}
                          error={fieldErrors[field.name]} />
                      </div>
                    ))}
                    <HeroTextField name="eyebrow" label="Eyebrow (optional)" limit={100}
                      placeholder="New collection" value={formData.eyebrow} onChange={handleInputChange}
                      error={fieldErrors.eyebrow} />
                  </div>
                </fieldset>
                {[
                  ['primaryButton', 'Primary CTA'],
                  ['secondaryButton', 'Secondary CTA'],
                ].map(([key, title]) => (
                  <HeroButtonFields key={key} buttonKey={key} title={title} button={formData[key]}
                    onToggle={(visible) => toggleButton(key, visible)} onChange={handleInputChange} errors={fieldErrors} />
                ))}
              </div>
            </div>
          </SectionCard>

          {/* C. Carousel Settings & Scheduling */}
          <SectionCard title="Carousel Settings &amp; Scheduling" icon={Layers}>
            <div className="space-y-4">

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Display order */}
                <div>
                  <label htmlFor="sortOrder" className="block text-xs font-semibold text-stone-700 mb-1">
                    Display Position
                  </label>
                  <input
                    type="number"
                    id="sortOrder"
                    name="sortOrder"
                    min="0"
                    step="1"
                    value={formData.sortOrder}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 text-xs bg-white border rounded-lg focus:outline-none focus:ring-1 text-stone-900 ${
                      fieldErrors.sortOrder ? 'border-red-400 focus:ring-red-400' : 'border-stone-300 focus:ring-brand-primary'
                    }`}
                  />
                  <p className="mt-1 text-[10px] text-stone-400">Lower numbers display first (0 = highest priority).</p>
                  {fieldErrors.sortOrder && <p className="mt-1 text-xs text-red-600">{fieldErrors.sortOrder}</p>}
                </div>

                {/* Active status */}
                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">Publish Status</label>
                  <div className="flex items-center justify-between p-2.5 rounded-lg border border-stone-200 bg-stone-50 h-9">
                    <div className="flex items-center space-x-2">
                      <span className={`w-2 h-2 rounded-full ${formData.isActive ? 'bg-emerald-500' : 'bg-stone-300'}`} />
                      <span className="text-xs font-medium text-stone-700">
                        {formData.isActive ? 'Active on storefront' : 'Hidden (Draft)'}
                      </span>
                    </div>
                    <ToggleSwitch
                      checked={formData.isActive}
                      onChange={(val) => setFormData((p) => ({ ...p, isActive: val }))}
                      label="Toggle banner active"
                    />
                  </div>
                  <p className="mt-1 text-[10px] text-stone-400">Draft banners are saved but not displayed.</p>
                </div>
              </div>

              {/* Scheduling */}
              <div className="pt-3 border-t border-stone-100">
                <div className="flex items-center space-x-1.5 mb-2.5">
                  <Clock className="w-3.5 h-3.5 text-stone-400" />
                  <span className="text-xs font-semibold text-stone-700">Optional Scheduling Window</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="startDate" className="block text-[11px] font-medium text-stone-600 mb-1">
                      Start Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      id="startDate"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleInputChange}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-primary text-stone-800"
                    />
                    <p className="mt-0.5 text-[10px] text-stone-400">Immediate if blank.</p>
                  </div>
                  <div>
                    <label htmlFor="endDate" className="block text-[11px] font-medium text-stone-600 mb-1">
                      End Date &amp; Time
                    </label>
                    <input
                      type="datetime-local"
                      id="endDate"
                      name="endDate"
                      value={formData.endDate}
                      onChange={handleInputChange}
                      className={`w-full px-2.5 py-1.5 text-xs bg-white border rounded-lg focus:outline-none focus:ring-1 text-stone-800 ${
                        fieldErrors.endDate ? 'border-red-400 focus:ring-red-400' : 'border-stone-300 focus:ring-brand-primary'
                      }`}
                    />
                    <p className="mt-0.5 text-[10px] text-stone-400">Indefinite if blank.</p>
                    {fieldErrors.endDate && <p className="mt-1 text-xs text-red-600">{fieldErrors.endDate}</p>}
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Mobile/tablet bottom action row */}
          <div className="flex items-center justify-end space-x-2 pt-1 xl:hidden">
            <Link to={ROUTES.BANNERS}>
              <Button variant="secondary" size="sm">Cancel</Button>
            </Link>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              className="inline-flex items-center space-x-1.5 shadow-xs"
            >
              {publishBtn}
            </Button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════════
            RIGHT COLUMN — Compact Sticky Live Preview + Summary
            ══════════════════════════════════════════════════════════════════════ */}
        <div className="xl:sticky xl:top-6 space-y-3">

          {/* Live preview card */}
          <BannerHeroPreview banner={formData} compact />

          {/* Configuration summary */}
          <div className="bg-white rounded-xl border border-stone-200 shadow-xs p-4">
            <h4 className="text-xs font-semibold text-stone-700 uppercase tracking-wide mb-3">
              Configuration Summary
            </h4>
            <div className="space-y-1.5">
              {[
                {
                  label: 'Artwork',
                  value: formData.image ? (
                    <span className="text-emerald-600 flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Uploaded</span>
                    </span>
                  ) : (
                    <span className="text-red-500 font-semibold">Required</span>
                  ),
                },
                {
                  label: 'Text Overlay',
                  value: showTextOverlay
                    ? <span className="text-brand-primary font-medium">Enabled</span>
                    : <span className="text-stone-400">Off (image-only)</span>,
                },
                {
                  label: 'Status',
                  value: formData.isActive
                    ? <span className="text-emerald-600 font-medium">Active</span>
                    : <span className="text-stone-400">Draft</span>,
                },
                {
                  label: 'Position',
                  value: <span className="font-mono text-stone-600">#{formData.sortOrder}</span>,
                },
                {
                  label: 'Scheduled',
                  value: formData.startDate || formData.endDate
                    ? <span className="text-amber-600 font-medium">Yes</span>
                    : <span className="text-stone-400">No</span>,
                },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="flex items-center justify-between py-1.5 border-b border-stone-50 last:border-0 text-xs"
                >
                  <span className="text-stone-500">{label}</span>
                  <span>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Desktop-only action buttons in right column */}
          <div className="hidden xl:flex items-center space-x-2">
            <Link to={ROUTES.BANNERS} className="flex-1">
              <Button variant="secondary" size="sm" className="w-full justify-center">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              form="banner-form"
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              className="flex-1 inline-flex items-center justify-center space-x-1.5 shadow-xs"
            >
              {publishBtn}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default BannerFormPage;
