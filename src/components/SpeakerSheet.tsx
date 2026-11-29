import { Check, Pause, Play } from 'lucide-react';
import { VOICES } from '../data/voices';
import type { DialogueSpeaker } from '../types/tts';
import { Bars, Cover } from './Cover';
import type { PreviewState } from './CreateView';
import { Sheet } from './Sheet';

interface SpeakerSheetProps {
  index: 0 | 1;
  speaker: DialogueSpeaker;
  preview: PreviewState | null;
  onChange: (patch: Partial<DialogueSpeaker>) => void;
  onPreviewVoice: (voiceName: string) => void;
  onClose: () => void;
}

/** Réglages d'un intervenant du dialogue : prénom, ton et voix. */
export function SpeakerSheet({ index, speaker, preview, onChange, onPreviewVoice, onClose }: SpeakerSheetProps) {
  return (
    <Sheet title={speaker.name || `Voix ${index + 1}`} onClose={onClose}>
      <div className="flex flex-col gap-3 pt-2">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted">
          Prénom
          <input
            type="text"
            value={speaker.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder={index === 0 ? 'Camille' : 'Thomas'}
            className="h-12 rounded-2xl border border-line bg-ground px-4 text-[16px] font-normal text-ink"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted">
          Ton
          <input
            type="text"
            value={speaker.style}
            onChange={(e) => onChange({ style: e.target.value })}
            placeholder="Chaleureux et curieux"
            className="h-12 rounded-2xl border border-line bg-ground px-4 text-[16px] font-normal text-ink"
          />
        </label>
        <p className="pt-2 text-[13px] font-semibold text-muted">Voix</p>
      </div>
      <ul>
        {VOICES.map((voice) => {
          const selected = voice.name === speaker.voiceName;
          const status = preview?.voice === voice.name ? preview.status : null;
          return (
            <li key={voice.name} className="flex h-16 items-center gap-3">
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ voiceName: voice.name })}
                className="flex h-16 min-w-0 flex-1 items-center gap-3 text-left"
              >
                <Cover voice={voice.name} size={44} />
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">{voice.name}</span>
                  <span className="truncate text-[13px] text-muted">{voice.tone}</span>
                </span>
                {selected && <Check className="ml-auto h-5 w-5 shrink-0 text-accent" aria-label="Sélectionnée" />}
              </button>
              <button
                type="button"
                onClick={() => onPreviewVoice(voice.name)}
                aria-label={status === 'playing' ? `Arrêter ${voice.name}` : `Écouter ${voice.name}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-raised"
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
    </Sheet>
  );
}
