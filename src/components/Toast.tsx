import type { ToastNotice } from '../types/tts';

export function Toast({ notice }: { notice: ToastNotice | null }) {
  if (!notice) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-safe">
      <div
        key={notice.id}
        role="status"
        aria-live="polite"
        className={`animate-toast mt-2 max-w-[420px] rounded-2xl px-4 py-3 text-[14px] font-semibold shadow-lg ${
          notice.kind === 'error' ? 'bg-danger text-ground' : 'bg-ink text-ground'
        }`}
      >
        {notice.message}
      </div>
    </div>
  );
}
