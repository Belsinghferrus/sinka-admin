import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react';

const panelHeight = 280;
const gap = 6;
const margin = 8;

export default function CustomDropdown({
  options = [],
  value,
  onChange,
  placeholder = 'Select an option',
  label,
  name,
  disabled = false,
  required = false,
  searchable = false,
  isLoading = false,
  clearable = false,
  multiple = false,
  description,
  error,
  className = '',
  emptyMessage = 'No results found',
  id,
  'aria-label': accessibleLabel,
}) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const listId = `${fieldId}-listbox`;
  const labelId = label ? `${fieldId}-label` : undefined;
  const errorId = typeof error === 'string' ? `${fieldId}-error` : undefined;
  const descriptionId = description ? `${fieldId}-description` : undefined;
  const root = useRef(null);
  const trigger = useRef(null);
  const panel = useRef(null);
  const search = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState(null);
  const unavailable = disabled || isLoading;
  const expanded = open && !unavailable;
  const selected = options.find((option) => Object.is(option.value, value));
  const selectedValues = multiple && Array.isArray(value) ? value : [];
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;
  const visibleOptions = query.trim()
    ? options.filter(({ label: optionLabel }) => optionLabel.toLowerCase().includes(query.trim().toLowerCase()))
    : options;
  const enabledIndices = visibleOptions.flatMap((option, index) => option.disabled ? [] : [index]);
  const activeOptionId = expanded && enabledIndices.includes(activeIndex) ? `${listId}-${activeIndex}` : undefined;
  const showClear = !multiple && clearable && !required && value != null && value !== '';

  function close(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) trigger.current?.focus({ preventScroll: true });
  }

  function show(fromEnd = false) {
    setQuery('');
    const current = options.findIndex((option) => !option.disabled && (
      multiple ? selectedValues.includes(option.value) : Object.is(option.value, value)
    ));
    const edge = fromEnd ? options.findLastIndex((option) => !option.disabled) : options.findIndex((option) => !option.disabled);
    setActiveIndex(current >= 0 ? current : edge);
    setOpen(true);
  }

  function select(option) {
    if (!option || option.disabled) return;
    if (multiple) {
      onChange?.(selectedValues.includes(option.value)
        ? selectedValues.filter((item) => item !== option.value)
        : [...selectedValues, option.value]);
      return;
    }
    close(true);
    if (!Object.is(option.value, value)) onChange?.(option.value);
  }

  function handleKeyDown(event) {
    if (event.key === 'Tab' && expanded) {
      close(event.target === search.current);
      return;
    }
    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!expanded) {
        show(event.key === 'ArrowUp');
      } else if (enabledIndices.length) {
        const index = enabledIndices.indexOf(activeIndex);
        const next = event.key === 'ArrowDown'
          ? Math.min(index + 1, enabledIndices.length - 1)
          : index < 0 ? enabledIndices.length - 1 : Math.max(0, index - 1);
        setActiveIndex(enabledIndices[next]);
      }
      return;
    }
    if (expanded && event.target !== search.current && (event.key === 'Home' || event.key === 'End')) {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? (enabledIndices[0] ?? -1) : (enabledIndices.at(-1) ?? -1));
      return;
    }
    if (expanded && (event.key === 'Enter' || (event.key === ' ' && event.target !== search.current))) {
      event.preventDefault();
      select(visibleOptions[activeIndex]);
    }
  }

  useLayoutEffect(() => {
    if (!expanded) return;
    function place() {
      const rect = trigger.current.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const bottom = top + (viewport?.height ?? window.innerHeight);
      const below = bottom - rect.bottom - gap - margin;
      const above = rect.top - top - gap - margin;
      const upward = below < panelHeight && above > below;
      setPosition({
        left: rect.left,
        width: rect.width,
        top: upward ? undefined : rect.bottom + gap,
        bottom: upward ? window.innerHeight - rect.top + gap : undefined,
        maxHeight: Math.max(0, Math.min(panelHeight, upward ? above : below)),
      });
    }
    place();
    const observer = new ResizeObserver(place);
    observer.observe(trigger.current);
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setOpen(false);
    });
    visibility.observe(trigger.current);
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    window.visualViewport?.addEventListener('resize', place);
    window.visualViewport?.addEventListener('scroll', place);
    return () => {
      observer.disconnect();
      visibility.disconnect();
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('resize', place);
      window.visualViewport?.removeEventListener('scroll', place);
    };
  }, [expanded]);

  const positioned = Boolean(position);
  useLayoutEffect(() => {
    if (expanded && searchable && positioned) search.current?.focus({ preventScroll: true });
  }, [expanded, searchable, positioned]);

  useEffect(() => {
    if (!expanded) return;
    function dismiss(event) {
      if (!root.current?.contains(event.target) && !panel.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [expanded]);

  useEffect(() => {
    const option = activeOptionId && document.getElementById(activeOptionId);
    const list = option?.parentElement;
    if (!list) return;
    const optionRect = option.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    if (optionRect.top < listRect.top) list.scrollTop += optionRect.top - listRect.top;
    else if (optionRect.bottom > listRect.bottom) list.scrollTop += optionRect.bottom - listRect.bottom;
  }, [activeOptionId]);

  const portalTarget = trigger.current?.closest('dialog[open]') ?? (position && document.body);

  return (
    <div ref={root} className={`min-w-0 ${className}`}>
      {label && <label id={labelId} htmlFor={fieldId} className="mb-1 block text-xs font-semibold text-stone-700">{label}{required && <span aria-hidden="true" className="text-red-600"> *</span>}</label>}
      {name && (multiple
        ? selectedValues.map((item) => <input key={item} type="hidden" name={name} value={item} disabled={disabled} />)
        : <input type="hidden" name={name} value={value ?? ''} disabled={disabled} />)}
      <div className="relative">
        <button
          ref={trigger}
          id={fieldId}
          type="button"
          role="combobox"
          aria-label={accessibleLabel ?? (!label ? placeholder : undefined)}
          aria-labelledby={labelId}
          aria-haspopup="listbox"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={searchable ? undefined : activeOptionId}
          aria-describedby={describedBy}
          aria-invalid={Boolean(error)}
          aria-required={required}
          aria-busy={isLoading}
          disabled={unavailable}
          onClick={() => expanded ? close() : show()}
          onKeyDown={handleKeyDown}
          className={`flex h-10 w-full items-center justify-between gap-2 rounded-md border bg-white px-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/20 disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500 ${error ? 'border-red-500' : expanded ? 'border-brand-primary ring-2 ring-brand-primary/20' : 'border-stone-300 enabled:hover:border-stone-400 focus-visible:border-brand-primary'}`}
        >
          <span className={`flex-1 truncate ${showClear ? 'mr-7' : ''} ${selected && !isLoading ? 'text-stone-900' : 'text-stone-500'}`}>
            {isLoading ? 'Loading…' : multiple && selectedValues.length ? `${selectedValues.length} selected` : selected?.label ?? placeholder}
          </span>
          {isLoading ? <Loader2 aria-hidden="true" className="size-4 shrink-0 animate-spin text-brand-primary" /> : <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-stone-500 transition-transform motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`} />}
        </button>
        {showClear && (
          <button type="button" aria-label={`Clear ${label ?? accessibleLabel ?? 'selection'}`} disabled={unavailable} onClick={() => { close(true); onChange?.(''); }} className="absolute inset-y-0 right-8 my-auto grid size-7 place-items-center rounded-md text-stone-500 hover:bg-stone-100 disabled:opacity-50">
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {multiple && selectedValues.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {selectedValues.map((item) => {
            const text = options.find((option) => Object.is(option.value, item))?.label ?? String(item);
            return (
              <button
                key={item}
                type="button"
                aria-label={`Remove ${text}`}
                disabled={disabled}
                onClick={() => { close(true); onChange?.(selectedValues.filter((entry) => entry !== item)); }}
                className="inline-flex min-h-7 max-w-full items-center gap-1.5 rounded-md bg-brand-primary-surface px-2 py-1 text-left text-xs font-medium text-brand-primary hover:bg-brand-primary-surface-hover disabled:opacity-50"
              >
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">{text}</span><X className="size-3 shrink-0" aria-hidden="true" />
              </button>
            );
          })}
          {clearable && !required && (
            <button type="button" disabled={disabled} onClick={() => { close(true); onChange?.([]); }} className="min-h-7 rounded-md px-2 text-xs font-medium text-stone-600 hover:bg-stone-100 disabled:opacity-50">Clear all</button>
          )}
        </div>
      )}
      {descriptionId && <p id={descriptionId} className="mt-1 text-xs text-stone-600">{description}</p>}
      {errorId && <p id={errorId} className="mt-1 text-xs text-red-700">{error}</p>}
      {position && portalTarget && createPortal(
        <div
          ref={panel}
          aria-hidden={!expanded || undefined}
          style={position}
          className={`fixed z-[100] flex flex-col overflow-hidden rounded-md border border-stone-200 bg-white shadow-lg transition-[opacity,translate,visibility] duration-150 motion-reduce:transition-none ${expanded ? 'visible translate-y-0 opacity-100 starting:translate-y-1 starting:opacity-0' : 'invisible pointer-events-none translate-y-1 opacity-0'}`}
        >
          {searchable && (
            <div className="relative shrink-0 border-b border-stone-200 p-2">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-stone-500" aria-hidden="true" />
              <input
                ref={search}
                role="combobox"
                aria-label={`Search ${label ?? accessibleLabel ?? 'options'}`}
                aria-expanded={expanded}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={activeOptionId}
                tabIndex={-1}
                placeholder="Search options…"
                value={query}
                onKeyDown={handleKeyDown}
                onChange={(event) => {
                  const next = event.target.value;
                  setQuery(next);
                  const matches = options.filter((option) => option.label.toLowerCase().includes(next.trim().toLowerCase()));
                  setActiveIndex(matches.findIndex((option) => !option.disabled));
                }}
                className="h-9 w-full rounded-md border border-stone-300 pl-8 pr-2 text-base text-stone-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 sm:text-sm"
              />
            </div>
          )}
          <ul id={listId} role="listbox" aria-multiselectable={multiple || undefined} aria-labelledby={labelId} aria-label={accessibleLabel ?? (!label ? placeholder : undefined)} className="min-h-0 overflow-y-auto overscroll-contain p-1">
            {visibleOptions.map((option, index) => {
              const checked = multiple ? selectedValues.includes(option.value) : Object.is(option.value, value);
              return (
                <li
                  key={`${option.value}-${index}`}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={checked}
                  aria-disabled={option.disabled || undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => { if (!option.disabled) setActiveIndex(index); }}
                  onClick={() => select(option)}
                  className={`flex min-h-8 items-center justify-between gap-2 rounded px-2.5 py-1.5 text-sm ${option.disabled ? 'cursor-not-allowed text-stone-400' : 'cursor-pointer text-stone-800'} ${checked || index === activeIndex ? 'bg-brand-primary-surface-hover text-brand-primary' : ''}`}
                >
                  {multiple && <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded border ${checked ? 'border-brand-primary bg-brand-primary text-white' : 'border-stone-300 bg-white'}`}>{checked && <Check className="size-3" />}</span>}
                  <span className={`min-w-0 break-words ${multiple ? 'flex-1' : ''}`}>{option.label}</span>
                  {!multiple && checked && <Check aria-hidden="true" className="size-4 shrink-0" />}
                </li>
              );
            })}
          </ul>
          {!visibleOptions.length && <p role="status" className="px-3 py-2 text-sm text-stone-600">{emptyMessage}</p>}
        </div>,
        portalTarget,
      )}
    </div>
  );
}
