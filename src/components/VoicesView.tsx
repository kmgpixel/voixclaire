import { useState } from 'react';
import { Check, MessagesSquare, Pause, Play, Search } from 'lucide-react';
import { VOICES } from '../data/voices';
import { voiceBars, voiceColor } from '../lib/voiceLook';
import type { DialogueSpeaker, VoiceOption } from '../types/tts';
import { Chip } from './Chip';
import { Bars, Cover } from './Cover';
import type { PreviewState } from './CreateView';
import { Sheet, SheetAction } from './Sheet';

type VoiceFilter = 'all' | 'Féminine' | 'Masculine' | 'Narration' | 'Conversation' | 'Journalisme' | 'Pédagogie';

const FILTERS: { id: VoiceFilter; label: string }[] = [
  { id: 'all', label: 'Toutes' },
  { id: 'Féminine', label: 'Féminines' },
  { id: 'Masculine', label: 'Masculines' },
  { id: 'Narration', label: 'Narration' },
  { id: 'Conversation', label: 'Conversation' },
  { id: 'Journalisme', label: 'Journalisme' },
  { id: 'Pédagogie', label: 'Pédagogie' },
];

interface VoicesViewProps {
  selectedVoice: string;
  speakers: [DialogueSpeaker, DialogueSpeaker];
  preview: PreviewState | null;
  onPreviewVoice: (voiceName: string) => void;
  onUseSolo: (voiceName: string) => void;
  onUseForSpeaker: (voiceName: string, index: 0 | 1) => void;
}

function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function VoicesView({ selectedVoice, speakers, preview, onPreviewVoice, onUseSolo, onUseForSpeaker }: VoicesViewProps) {
  const [filter, setFilter] = useState<VoiceFilter>('all');
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<VoiceOption | null>(null);

  const needle = normalize(query.trim());
  const filtered = VOICES.filter((voice) => {
    if (filter !== 'all' && voice.gender !== filter && voice.register !== filter) return false;
    if (!needle) return true;
    return normalize(`${voice.name} ${voice.tone} ${voice.register} ${voice.gender} ${voice.description}`).includes(needle);
  });

  return (
    <div className="flex flex-col gap-4 px-5 pb-6 pt-3">
      <header className="flex h-11 items-center justify-between">
        <h1 className="font-display text-[34px] font-bold tracking-tight">Voix</h1>
        <span className="text-[13px] text-muted">
          {filtered.length} voix
        </span>
      </header>

      <div className="flex h-12 items-center gap-2.5 rounded-full bg-surface px-4 text-muted">
        <Search className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
        <label htmlFor="voice-search" className="sr-only">
          Chercher une voix
        </label>
        <input
          id="voice-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Chaleureuse, grave, podcast…"
          className="min-w-0 flex-1 bg-transparent text-[16px] text-ink"
        />
      </div>

      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {FILTERS.map((item) => (
          <Chip key={item.id} selected={filter === item.id} onClick={() => setFilter(item.id)}>
            {item.label}
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-[15px] text-muted">Aucune voix ne correspond.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="h-11 rounded-full border border-line px-5 text-[14px] font-semibold"
          >
            Tout réafficher
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-4">
          {filtered.map((voice) => {
            const selected = voice.name === selectedVoice;
            const status = preview?.voice === voice.name ? preview.status : null;
            return (
              <li key={voice.name} className="relative flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setDetail(voice)}
                  aria-label={`${voice.name}, ${voice.tone}. Voir les options`}
                  className="flex flex-col gap-2 text-left"
                >
                  <span
                    className="relative flex h-28 w-full items-center justify-center rounded-[20px]"
                    style={{ background: voiceColor(voice.name) }}
                  >
                    <Bars values={voiceBars(voice.name)} height={64} barWidth={7} gap={6} pulse={status === 'playing'} />
                    {selected && (
                      <span className="absolute left-2.5 top-2.5 flex h-6 items-center rounded-full bg-ground px-2.5 text-[11px] font-semibold text-ink">
                        Ma voix
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col gap-0.5 px-0.5">
                    <span className="text-[15px] font-semibold">{voice.name}</span>
                    <span className="truncate text-[13px] text-muted">{voice.tone}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onPreviewVoice(voice.name)}
                  aria-label={status === 'playing' ? `Arrêter ${voice.name}` : `Écouter ${voice.name}`}
                  className="absolute right-2 top-[60px] flex h-11 w-11 items-center justify-center rounded-full bg-ground text-ink"
                >
                  {status === 'loading' ? (
                    <Bars values={[0.5, 1, 0.7]} height={14} barWidth={3} color="#F5F5F3" pulse />
                  ) : status === 'playing' ? (
                    <Pause className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {detail && (
        <Sheet title={detail.name} onClose={() => setDetail(null)}>
          <div className="flex items-center gap-4 pb-3 pt-2">
            <Cover voice={detail.name} size={72} />
            <p className="text-[14px] leading-relaxed text-soft">
              <span className="text-muted">
                {detail.gender} · {detail.register}
              </span>
              <br />
              {detail.description}
            </p>
          </div>
          <SheetAction
            icon={<Play className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true" />}
            label="Écouter un extrait"
            onClick={() => onPreviewVoice(detail.name)}
          />
          <SheetAction
            icon={<Check className="h-[18px] w-[18px]" aria-hidden="true" />}
            label="Lire mon texte avec cette voix"
            onClick={() => {
              onUseSolo(detail.name);
              setDetail(null);
            }}
          />
          {([0, 1] as const).map((idx) => (
            <SheetAction
              key={idx}
              icon={<MessagesSquare className="h-[18px] w-[18px]" aria-hidden="true" />}
              label={`Donner cette voix à ${speakers[idx].name || `la voix ${idx + 1}`}`}
              hint="Dans le dialogue"
              onClick={() => {
                onUseForSpeaker(detail.name, idx);
                setDetail(null);
              }}
            />
          ))}
        </Sheet>
      )}
    </div>
  );
}
