import { AudioLines, LayoutGrid, Library } from 'lucide-react';
import type { AppView } from '../types/tts';

interface TabBarProps {
  active: AppView;
  onSelect: (view: AppView) => void;
}

const TABS = [
  { id: 'studio', label: 'Créer', Icon: AudioLines },
  { id: 'voices', label: 'Voix', Icon: LayoutGrid },
  { id: 'library', label: 'Bibliothèque', Icon: Library },
] as const;

export function TabBar({ active, onSelect }: TabBarProps) {
  return (
    <nav aria-label="Navigation" className="pb-safe flex shrink-0 justify-between border-t border-line bg-ground px-6 pt-2">
      {TABS.map(({ id, label, Icon }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex h-[50px] w-24 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              isActive ? 'text-accent' : 'text-muted'
            }`}
          >
            <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
