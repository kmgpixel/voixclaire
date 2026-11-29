import { useRef, type PointerEvent } from 'react';
import { Check, ChevronDown, Download, Pause, Play, RotateCcw, RotateCw, Share, SquarePen } from 'lucide-react';
import { formatDuration } from '../lib/audioUtils';
import { voiceBars, voiceColor } from '../lib/voiceLook';
import type { ActiveTrack } from '../types/tts';
import { Cover } from './Cover';

function trackVoices(track: ActiveTrack): [string, string | undefined] {
  if (track.scriptPayload.mode === 'solo') return [track.scriptPayload.voiceName, undefined];
  return [track.scriptPayload.speakers[0].voiceName, track.scriptPayload.speakers[1].voiceName];
}

function clock(seconds: number): string {
  return formatDuration(seconds).replace(/^0/, '');
}

interface MiniPlayerProps {
  track: ActiveTrack;
  isPlaying: boolean;
  progress: number;
  onTogglePlay: () => void;
  onOpen: () => void;
}

export function MiniPlayer({ track, isPlaying, progress, onTogglePlay, onOpen }: MiniPlayerProps) {
  const [first, second] = trackVoices(track);
  return (
    <div className="relative mx-2 mb-2 flex h-[60px] shrink-0 items-center overflow-hidden rounded-2xl bg-raised">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Ouvrir le lecteur : ${track.title}`}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 pl-2 text-left"
      >
        <Cover voice={first} secondVoice={second} size={44} pulse={isPlaying} />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-[14px] font-semibold">{track.title}</span>
          <span className="truncate text-[12px] text-muted">{track.voiceSummary.replace(' & ', ' et ')}</span>
        </span>
      </button>
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? 'Mettre en pause' : 'Lire'}
        className="mr-1 flex h-11 w-11 shrink-0 items-center justify-center"
      >
        {isPlaying ? (
          <Pause className="h-5 w-5" fill="currentColor" aria-hidden="true" />
        ) : (
          <Play className="h-5 w-5" fill="currentColor" aria-hidden="true" />
        )}
      </button>
      <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-0.5 bg-[#3A3A40]">
        <span className="block h-0.5 bg-accent" style={{ width: `${Math.round(progress * 100)}%` }} />
      </span>
    </div>
  );
}

interface PlayerScreenProps {
  track: ActiveTrack;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  isSaving: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onSkip: (deltaSec: number) => void;
  onCycleSpeed: () => void;
  onSave: () => void;
  onEdit: () => void;
  onShare: () => void;
}

export function PlayerScreen(props: PlayerScreenProps) {
  const { track, isPlaying, currentTime, duration } = props;
  const [first, second] = trackVoices(track);
  const total = duration > 0 ? duration : track.durationSec;
  const progress = total > 0 ? Math.min(1, currentTime / total) : 0;
  const isSaved = Boolean(track.savedId);
  const dragging = useRef(false);

  const seekFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (total <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    props.onSeek(ratio * total);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lecteur"
      className="animate-sheet fixed inset-0 z-40 flex justify-center bg-ground"
    >
      <div className="no-scrollbar pt-safe pb-safe flex w-full max-w-[480px] flex-col overflow-y-auto px-6">
        <header className="-mx-2.5 flex h-11 shrink-0 items-center justify-between">
          <button type="button" onClick={props.onClose} aria-label="Réduire le lecteur" className="flex h-11 w-11 items-center justify-center">
            <ChevronDown className="h-6 w-6" aria-hidden="true" />
          </button>
          <span className="text-[13px] font-semibold text-muted">Lecture en cours</span>
          <span className="w-11" />
        </header>

        <div className="flex min-h-0 flex-1 items-center justify-center py-5">
          <div className="aspect-square w-full max-w-[320px]">
            <CoverLarge voice={first} secondVoice={second} pulse={isPlaying} />
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="font-display line-clamp-2 text-[22px] font-bold leading-tight tracking-tight">{track.title}</h1>
            <p className="truncate text-[15px] text-muted">{track.voiceSummary.replace(' & ', ' et ')}</p>
          </div>
          <button
            type="button"
            onClick={props.onSave}
            disabled={isSaved || props.isSaving}
            aria-label={isSaved ? 'Enregistré sur cet appareil' : 'Enregistrer dans la bibliothèque'}
            className={`flex h-11 shrink-0 items-center justify-center gap-2 rounded-full text-[14px] font-bold ${
              isSaved ? 'w-11 bg-accent text-ground' : 'border border-line bg-surface px-4 text-ink'
            }`}
          >
            {isSaved ? (
              <Check className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
            ) : (
              <>
                <Download className="h-[18px] w-[18px]" aria-hidden="true" />
                Enregistrer
              </>
            )}
          </button>
        </div>

        <div
          role="slider"
          tabIndex={0}
          aria-label="Position de lecture"
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(currentTime)}
          aria-valuetext={`${clock(currentTime)} sur ${clock(total)}`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            seekFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (dragging.current) seekFromPointer(e);
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') props.onSkip(5);
            if (e.key === 'ArrowLeft') props.onSkip(-5);
          }}
          className="mt-5 flex h-14 shrink-0 touch-none items-center justify-between"
        >
          {track.peaks.map((peak, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="w-[3px] rounded-full"
              style={{
                height: `${Math.round(Math.max(14, peak * 100))}%`,
                background: index / Math.max(1, track.peaks.length - 1) <= progress ? '#D4FF3A' : '#3A3A40',
              }}
            />
          ))}
        </div>
        <div className="mt-1.5 flex shrink-0 justify-between text-[12px] tabular-nums text-muted">
          <span>{clock(currentTime)}</span>
          <span>{clock(total)}</span>
        </div>

        <div className="mt-4 flex shrink-0 items-center justify-center gap-7">
          <button type="button" onClick={() => props.onSkip(-10)} aria-label="Reculer de 10 secondes" className="relative flex h-14 w-14 items-center justify-center">
            <RotateCcw className="h-8 w-8" strokeWidth={1.6} aria-hidden="true" />
            <span aria-hidden="true" className="absolute text-[9px] font-bold">10</span>
          </button>
          <button
            type="button"
            onClick={props.onTogglePlay}
            aria-label={isPlaying ? 'Mettre en pause' : 'Lire'}
            className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-ink text-ground"
          >
            {isPlaying ? (
              <Pause className="h-8 w-8" fill="currentColor" aria-hidden="true" />
            ) : (
              <Play className="h-8 w-8 translate-x-0.5" fill="currentColor" aria-hidden="true" />
            )}
          </button>
          <button type="button" onClick={() => props.onSkip(10)} aria-label="Avancer de 10 secondes" className="relative flex h-14 w-14 items-center justify-center">
            <RotateCw className="h-8 w-8" strokeWidth={1.6} aria-hidden="true" />
            <span aria-hidden="true" className="absolute text-[9px] font-bold">10</span>
          </button>
        </div>

        <div className="mt-5 flex shrink-0 items-center justify-between pb-2">
          <button
            type="button"
            onClick={props.onCycleSpeed}
            aria-label={`Vitesse de lecture : ${props.playbackRate} fois`}
            className="h-12 min-w-[64px] rounded-full border border-line bg-surface px-4 text-[14px] font-bold tabular-nums"
          >
            {String(props.playbackRate).replace('.', ',')}×
          </button>
          <button type="button" onClick={props.onEdit} className="flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[14px] font-semibold">
            <SquarePen className="h-[18px] w-[18px]" aria-hidden="true" />
            Modifier
          </button>
          <button type="button" onClick={props.onShare} className="flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[14px] font-semibold">
            <Share className="h-[18px] w-[18px]" aria-hidden="true" />
            Partager
          </button>
        </div>
      </div>
    </div>
  );
}


function CoverLarge({ voice, secondVoice, pulse }: { voice: string; secondVoice?: string; pulse: boolean }) {
  const first = voiceColor(voice);
  const second = secondVoice ? voiceColor(secondVoice) : first;
  const values = [...voiceBars(voice), voiceBars(voice, 6)[5]];
  return (
    <div
      className="flex h-full w-full items-center justify-center gap-[4.5%] rounded-[28px]"
      style={{ background: second !== first ? `linear-gradient(90deg, ${first} 50%, ${second} 50%)` : first }}
    >
      {values.map((value, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={`w-[6%] rounded-full bg-ground ${pulse ? 'bar-pulse' : ''}`}
          style={{ height: `${Math.round(value * 62)}%`, animationDelay: `${index * 0.12}s`, animationDuration: '1.4s' }}
        />
      ))}
    </div>
  );
}
