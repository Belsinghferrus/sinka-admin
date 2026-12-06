import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';

export default function RoomDialog({ title, subtitle, icon, children, footer, busy = false, compact = false, onClose, onSubmit }) {
  const dialog = useRef(null);
  const Icon = icon;
  const titleId = useId();
  const subtitleId = useId();
  const Container = onSubmit ? 'form' : 'div';

  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element.showModal();
    element.querySelector('[data-initial-focus]')?.focus({ preventScroll: true });
    return () => {
      element.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
      className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-hidden rounded-2xl border border-stone-200 bg-white p-0 shadow-2xl backdrop:bg-stone-950/40 backdrop:backdrop-blur-[2px] ${compact ? 'max-w-md' : 'max-w-[54rem]'}`}
    >
      <Container onSubmit={onSubmit} className="flex max-h-[calc(90dvh-2px)] min-w-0 flex-col">
        <header className="flex shrink-0 items-start gap-3 border-b border-stone-200 px-4 py-4 sm:px-6">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-brand-primary-surface-hover text-brand-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="break-words text-lg font-semibold sm:text-xl">{title}</h2>
            {subtitle && <p id={subtitleId} className="mt-0.5 text-sm text-stone-600">{subtitle}</p>}
          </div>
          <Button variant="ghost" size="sm" aria-label="Close dialog" disabled={busy} onClick={onClose}>
            <X className="size-5" aria-hidden="true" />
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">{children}</div>
        {footer && <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-stone-200 px-4 py-3 sm:px-6">{footer}</footer>}
      </Container>
    </dialog>
  );
}
