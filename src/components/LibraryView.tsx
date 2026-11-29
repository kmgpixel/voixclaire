import { useState } from 'react';
import { Ellipsis, PencilLine, Play, Search, Share, SquarePen, Trash2 } from 'lucide-react';
import { formatBytes, formatDuration } from '../lib/audioUtils';
import type { SavedAudioItem } from '../types/tts';
import { Chip } from './Chip';
import { Bars, Cover } from './Cover';
import { Sheet, SheetAction } from './Sheet';

type ModeFilter = 'all' | 'solo' | 'dialogue';

interface LibraryViewProps {
  items: SavedAudioItem[];
  isLoading: boolean;
  activeSavedId: string | null;
  isPlaying: boolean;
  isQueueActive: boolean;
  onPlayItem: (item: SavedAudioItem) => void;
  onPlayAll: (items: SavedAudioItem[]) => void;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onEdit: (item: SavedAudioItem) => void;
  onShare: (item: SavedAudioItem) => void;
  onGoCreate: () => void;
}

function coverVoices(item: SavedAudioItem): [string, string | undefined] {
  if (item.scriptPayload.mode === 'solo') return [item.scriptPayload.voiceName, undefined];
  return [item.scriptPayload.speakers[0].voiceName, item.scriptPayload.speakers[1].voiceName];
}

function shortDate(timestamp: number): string {
  const now = new Date();
  const date = new Date(timestamp);
  const days = Math.round(
    (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
      new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) /
      86400000,
  );
  if (days === 0) return 'aujourd’hui';
  if (days === 1) return 'hier';
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' }).format(date);
}

export function LibraryView(props: LibraryViewProps) {
  const { items, isLoading, activeSavedId, isPlaying } = props;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ModeFilter>('all');
  const [menuItem, setMenuItem] = useState<SavedAudioItem | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const needle = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (filter !== 'all' && item.mode !== filter) return false;
    if (!needle) return true;
    return `${item.title} ${item.textPreview} ${item.voiceSummary}`.toLowerCase().includes(needle);
  });
  const totalBytes = items.reduce((sum, item) => sum + item.sizeBytes, 0);

  const closeMenu = () => {
    setMenuItem(null);
    setRenaming(null);
    setConfirmDelete(false);
  };

  return (
    <div className="flex min-h-full flex-col gap-3.5 px-5 pb-6 pt-3">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-[34px] font-bold tracking-tight">Bibliothèque</h1>
        <p className="text-[13px] text-muted">
          {items.length === 0
            ? 'Tes enregistrements restent sur cet appareil, lisibles sans réseau'
            : `${items.length} enregistrement${items.length > 1 ? 's' : ''} sur cet appareil · ${formatBytes(totalBytes)}`}
        </p>
      </header>

      {isLoading ? (
        <p className="py-16 text-center text-[15px] text-muted">Ouverture de la bibliothèque…</p>
      ) : items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 pb-10 text-center">
          <Cover voice="Kore" size={88} />
          <div className="flex flex-col gap-1.5">
            <p className="font-display text-[20px] font-bold">Rien à écouter pour l’instant</p>
            <p className="max-w-[260px] text-[14px] leading-relaxed text-muted">
              Génère une voix puis touche Enregistrer : elle apparaîtra ici.
            </p>
          </div>
          <button type="button" onClick={props.onGoCreate} className="h-12 rounded-full bg-accent px-6 text-[15px] font-bold text-ground">
            Créer une lecture
          </button>
        </div>
      ) : (
        <>
          <div className="no-scrollbar -mx-5 flex items-center gap-2 overflow-x-auto px-5">
            <button
              type="button"
              onClick={() => props.onPlayAll(filtered)}
              disabled={filtered.length === 0}
              className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-accent px-[22px] text-[15px] font-bold text-ground disabled:opacity-40"
            >
              <Play className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true" />
              {props.isQueueActive ? 'Arrêter la suite' : 'Tout lire'}
            </button>
            <Chip selected={filter === 'all'} onClick={() => setFilter('all')}>
              Tout
            </Chip>
            <Chip selected={filter === 'solo'} onClick={() => setFilter('solo')}>
              Une voix
            </Chip>
            <Chip selected={filter === 'dialogue'} onClick={() => setFilter('dialogue')}>
              Dialogues
            </Chip>
          </div>

          {items.length > 5 && (
            <div className="flex h-12 items-center gap-2.5 rounded-full bg-surface px-4 text-muted">
              <Search className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <label htmlFor="library-search" className="sr-only">
                Chercher dans la bibliothèque
              </label>
              <input
                id="library-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Chercher un titre, une voix…"
                className="min-w-0 flex-1 bg-transparent text-[16px] text-ink"
              />
            </div>
          )}

          {filtered.length === 0 ? (
            <p className="py-12 text-center text-[15px] text-muted">Aucun enregistrement ne correspond.</p>
          ) : (
            <ul className="flex flex-col">
              {filtered.map((item) => {
                const [first, second] = coverVoices(item);
                const isActive = activeSavedId === item.id;
                return (
                  <li key={item.id} className="flex h-16 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => props.onPlayItem(item)}
                      aria-label={isActive && isPlaying ? `Mettre en pause ${item.title}` : `Écouter ${item.title}`}
                      className="flex h-16 min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <Cover voice={first} secondVoice={second} size={48} pulse={isActive && isPlaying} />
                      <span className="flex min-w-0 flex-col gap-[3px]">
                        <span className={`truncate text-[15px] font-semibold ${isActive ? 'text-accent' : 'text-ink'}`}>
                          {item.title}
                        </span>
                        <span className="truncate text-[13px] text-muted">
                          {item.voiceSummary.replace(' & ', ' et ')} · {formatDuration(item.durationSec).replace(/^0/, '')} ·{' '}
                          {shortDate(item.createdAt)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMenuItem(item)}
                      aria-label={`Options pour ${item.title}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center text-muted"
                    >
                      <Ellipsis className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {menuItem && (
        <Sheet title={renaming !== null ? 'Renommer' : menuItem.title} onClose={closeMenu}>
          {renaming !== null ? (
            <form
              className="flex flex-col gap-3 pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                const next = renaming.trim();
                if (next) void props.onRename(menuItem.id, next);
                closeMenu();
              }}
            >
              <label htmlFor="rename-input" className="sr-only">
                Nouveau titre
              </label>
              <input
                id="rename-input"
                type="text"
                autoFocus
                value={renaming}
                onChange={(e) => setRenaming(e.target.value)}
                className="h-12 rounded-2xl border border-line bg-ground px-4 text-[16px]"
              />
              <button type="submit" className="h-12 rounded-full bg-accent text-[15px] font-bold text-ground">
                Valider
              </button>
            </form>
          ) : confirmDelete ? (
            <div className="flex flex-col gap-3 pt-2">
              <p className="text-[14px] leading-relaxed text-soft">
                L’audio sera retiré de cet appareil. Cette action est définitive.
              </p>
              <button
                type="button"
                onClick={() => {
                  void props.onDelete(menuItem.id);
                  closeMenu();
                }}
                className="h-12 rounded-full bg-danger text-[15px] font-bold text-ground"
              >
                Supprimer
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="h-12 rounded-full border border-line text-[15px] font-semibold">
                Garder
              </button>
            </div>
          ) : (
            <>
              <SheetAction
                icon={<SquarePen className="h-[18px] w-[18px]" aria-hidden="true" />}
                label="Modifier le texte"
                hint="Rouvre le script dans Créer"
                onClick={() => {
                  props.onEdit(menuItem);
                  closeMenu();
                }}
              />
              <SheetAction
                icon={<PencilLine className="h-[18px] w-[18px]" aria-hidden="true" />}
                label="Renommer"
                onClick={() => setRenaming(menuItem.title)}
              />
              <SheetAction
                icon={<Share className="h-[18px] w-[18px]" aria-hidden="true" />}
                label="Partager le fichier audio"
                hint={`WAV · ${formatBytes(menuItem.sizeBytes)}`}
                onClick={() => {
                  props.onShare(menuItem);
                  closeMenu();
                }}
              />
              <SheetAction
                icon={<Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />}
                label="Supprimer"
                danger
                onClick={() => setConfirmDelete(true)}
              />
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

