import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';

const exitDuration = 200;

export default function RoomDialog({
  title, subtitle, icon, headerAside, children, footer, busy = false, compact = false,
  animated = false, appearance, onClose, onSubmit,
}) {
  const dialog = useRef(null);
  const closeTimer = useRef(null);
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
      window.clearTimeout(closeTimer.current);
      element.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  function closeDialog() {
    if (busy || closeTimer.current !== null) return;
    if (!animated || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }
    dialog.current.close();
    closeTimer.current = window.setTimeout(onClose, exitDuration);
  }

  const defaultAppearance = `rounded-2xl shadow-2xl ${compact ? 'max-w-md' : 'max-w-[54rem]'}`;

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      onCancel={(event) => { event.preventDefault(); closeDialog(); }}
      className={`fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-hidden border border-stone-200 bg-white p-0 backdrop:bg-stone-950/40 backdrop:backdrop-blur-[2px] ${appearance ?? defaultAppearance} ${animated ? 'opacity-0 transition-[opacity,display,overlay] transition-discrete duration-200 open:opacity-100 starting:open:opacity-0 backdrop:opacity-0 backdrop:transition-opacity backdrop:duration-200 open:backdrop:opacity-100 starting:open:backdrop:opacity-0 motion-reduce:transition-none motion-reduce:backdrop:transition-none' : ''}`}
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
          {headerAside}
          <Button variant="ghost" size="sm" aria-label="Close dialog" disabled={busy} onClick={closeDialog}>
            <X className="size-5" aria-hidden="true" />
          </Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">{children}</div>
        {footer && <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-stone-200 px-4 py-3 sm:px-6">{typeof footer === 'function' ? footer(closeDialog) : footer}</footer>}
      </Container>
    </dialog>
  );
}
