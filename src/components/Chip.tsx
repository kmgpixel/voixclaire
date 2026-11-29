import type { ReactNode } from 'react';

interface ChipProps {
  selected?: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function Chip({ selected = false, onClick, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`h-11 shrink-0 whitespace-nowrap rounded-full px-[18px] text-[14px] ${
        selected ? 'bg-ink font-semibold text-ground' : 'border border-line bg-surface font-medium text-ink'
      }`}
    >
      {children}
    </button>
  );
}
