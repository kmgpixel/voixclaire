import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Panneau qui monte du bas de l'écran. */
export function Sheet({ title, onClose, children }: SheetProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button
        type="button"
        aria-label="Fermer"
        onClick={onClose}
        className="animate-fade absolute inset-0 bg-black/60"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="animate-sheet pb-safe relative flex max-h-[86dvh] w-full max-w-[480px] flex-col rounded-t-[28px] bg-surface"
      >
        <div className="flex items-center justify-between pl-6 pr-3 pt-4">
          <h2 className="font-display text-[20px] font-bold tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="no-scrollbar overflow-y-auto px-6 pb-4 pt-2">{children}</div>
      </div>
    </div>
  );
}

interface SheetActionProps {
  icon: ReactNode;
  label: string;
  hint?: string;
  danger?: boolean;
  onClick: () => void;
}

export function SheetAction({ icon, label, hint, danger = false, onClick }: SheetActionProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-14 w-full items-center gap-4 py-2 text-left ${danger ? 'text-danger' : 'text-ink'}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised">{icon}</span>
      <span className="flex min-w-0 flex-col">
        <span className="text-[15px] font-semibold">{label}</span>
        {hint && <span className="text-[13px] text-muted">{hint}</span>}
      </span>
    </button>
  );
}
