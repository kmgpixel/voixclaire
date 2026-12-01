import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Eraser,
  FileUp,
  Pause,
  Play,
  Plus,
  Repeat2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { DIALOGUE_TEMPLATES, SOLO_TEMPLATES, STYLE_PRESETS, VOCAL_CUES, VOICES } from '../data/voices';
import { countWords, estimateReadingSeconds } from '../lib/audioUtils';
import { MAX_CHARS } from '../lib/tts';
import { voiceColor } from '../lib/voiceLook';
import type { DialogueSpeaker, DialogueTurn, StudioMode } from '../types/tts';
import { AutoTextarea } from './AutoTextarea';
import { Chip } from './Chip';
import { Bars, Cover } from './Cover';
import { Sheet, SheetAction } from './Sheet';

export interface PreviewState {
  voice: string;
  status: 'loading' | 'playing';
}

interface CreateViewProps {
  mode: StudioMode;
  onChangeMode: (mode: StudioMode) => void;
  title: string;
  onChangeTitle: (title: string) => void;
  soloText: string;
  onChangeSoloText: (text: string) => void;
  soloVoice: string;
  onChangeSoloVoice: (voiceName: string) => void;
  soloStyle: string;
  onChangeSoloStyle: (style: string) => void;
  speakers: [DialogueSpeaker, DialogueSpeaker];
  turns: DialogueTurn[];
  onChangeTurns: (turns: DialogueTurn[]) => void;
  onEditSpeaker: (index: 0 | 1) => void;
  onApplySoloTemplate: (id: string) => void;
  onApplyDialogueTemplate: (id: string) => void;
  onClear: () => void;
  isGenerating: boolean;
  isOffline: boolean;
  hasKey: boolean;
  error: { message: string; needsKey: boolean; detail?: string } | null;
  preview: PreviewState | null;
  onPreviewVoice: (voiceName: string) => void;
  onGenerate: (override?: { text: string; title: string }) => void;
  onPrimeAudio: () => void;
  onOpenVoices: () => void;
  onOpenSettings: () => void;
  onOpenKey: () => void;
  onNotify: (kind: 'info' | 'error', message: string) => void;
}

/** Titre tiré des premiers mots du texte. */
function titleFrom(text: string): string {
  const firstLine = text.split(/\n|(?<=[.!?…])\s/)[0].trim();
  if (firstLine.length <= 44) return firstLine.replace(/[.…]+$/, '');
  const cut = firstLine.slice(0, 44);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 20 ? cut.lastIndexOf(' ') : 44)}…`;
}

function formatEstimate(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  return `${mins}:${String(seconds % 60).padStart(2, '0')}`;
}

export function CreateView(props: CreateViewProps) {
  const {
    mode,
    soloText,
    soloVoice,
    soloStyle,
    speakers,
    turns,
    isGenerating,
    isOffline,
    hasKey,
    error,
    preview,
  } = props;

  const [showExamples, setShowExamples] = useState(false);
  const [customStyle, setCustomStyle] = useState(false);
  const [focusedTurn, setFocusedTurn] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ title: string; text: string } | null>(null);
  const soloRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 12000);
    return () => window.clearTimeout(timer);
  }, [undo]);
  const turnRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const activeText = mode === 'solo' ? soloText : turns.map((t) => t.text).join(' ');
  const charCount = activeText.trim().length;
  const overLimit = charCount > MAX_CHARS;
  const estimate = estimateReadingSeconds(activeText);
  const filledTurns = turns.filter((t) => t.text.trim()).length;

  const selectedVoice = VOICES.find((v) => v.name === soloVoice) ?? VOICES[0];
  const carousel = [selectedVoice, ...VOICES.filter((v) => v.name !== selectedVoice.name).slice(0, 9)];
  const presetMatch = STYLE_PRESETS.find((p) => p.prompt === soloStyle);
  const showCustom = customStyle || (!presetMatch && soloStyle.trim().length > 0);
  const previewHere = preview?.voice === selectedVoice.name ? preview.status : null;

  /** Remplace tout le texte par le presse-papiers, en un toucher, et peut lancer l'écoute. */
  const replaceFromClipboard = async (listen: boolean) => {
    const canListen = listen && hasKey && !isOffline && !isGenerating;
    if (canListen) props.onPrimeAudio();
    let pasted = '';
    try {
      pasted = (await navigator.clipboard.readText()).trim();
    } catch {
      props.onNotify('info', 'Autorise le collage, ou appuie longuement dans le texte puis « Coller ».');
      return;
    }
    if (!pasted) {
      props.onNotify('info', 'Rien à coller : copie d’abord un texte.');
      return;
    }
    const text = pasted.slice(0, MAX_CHARS);
    const nextTitle = titleFrom(text);
    if (soloText.trim()) setUndo({ title: props.title, text: soloText });
    props.onChangeTitle(nextTitle);
    props.onChangeSoloText(text);
    if (pasted.length > MAX_CHARS) props.onNotify('info', 'Texte coupé à 5 000 caractères.');
    if (canListen) props.onGenerate({ text, title: nextTitle });
    else if (listen && !hasKey) props.onOpenKey();
  };

  const eraseSolo = () => {
    if (soloText.trim()) setUndo({ title: props.title, text: soloText });
    props.onChangeTitle('');
    props.onChangeSoloText('');
    requestAnimationFrame(() => soloRef.current?.focus());
  };

  const restoreUndo = () => {
    if (!undo) return;
    props.onChangeTitle(undo.title);
    props.onChangeSoloText(undo.text);
    setUndo(null);
  };

  const handleImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = (await file.text()).trim().slice(0, MAX_CHARS);
      if (!content) return;
      props.onChangeMode('solo');
      props.onChangeTitle(file.name.replace(/\.[^.]+$/, ''));
      props.onChangeSoloText(content);
      setShowExamples(false);
    } catch {
      props.onNotify('error', 'Ce fichier n’a pas pu être lu.');
    }
  };

  const updateTurn = (id: string, patch: Partial<DialogueTurn>) =>
    props.onChangeTurns(turns.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const addTurn = () => {
    const last = turns[turns.length - 1];
    const speakerIndex: 0 | 1 = last ? (last.speakerIndex === 0 ? 1 : 0) : 0;
    const id = `turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    props.onChangeTurns([...turns, { id, speakerIndex, text: '' }]);
    requestAnimationFrame(() => turnRefs.current[id]?.focus());
  };

  const removeTurn = (id: string) => {
    if (turns.length <= 1) updateTurn(id, { text: '' });
    else props.onChangeTurns(turns.filter((t) => t.id !== id));
  };

  const moveTurn = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= turns.length) return;
    const copy = [...turns];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    props.onChangeTurns(copy);
  };

  const insertCue = (id: string, token: string) => {
    const turn = turns.find((t) => t.id === id);
    if (!turn) return;
    const el = turnRefs.current[id];
    const start = el?.selectionStart ?? turn.text.length;
    const end = el?.selectionEnd ?? turn.text.length;
    const before = turn.text.slice(0, start);
    const after = turn.text.slice(end);
    const insertion = `${before && !before.endsWith(' ') ? ' ' : ''}${token}${after && !after.startsWith(' ') ? ' ' : ''}`;
    updateTurn(id, { text: `${before}${insertion}${after}` });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + insertion.length, start + insertion.length);
    });
  };

  const nextSpeaker = speakers[turns[turns.length - 1]?.speakerIndex === 0 ? 1 : 0];

  let cta: { label: string; disabled: boolean; action: () => void };
  if (isGenerating) {
    cta = {
      label: mode === 'solo' ? `${selectedVoice.name} prépare ta lecture…` : 'Préparation du dialogue…',
      disabled: true,
      action: () => {},
    };
  } else if (isOffline) {
    cta = { label: 'Hors ligne pour le moment', disabled: true, action: () => {} };
  } else if (!hasKey) {
    cta = { label: 'Ajouter ma clé Gemini', disabled: false, action: props.onOpenKey };
  } else {
    cta = {
      label: mode === 'solo' ? `Écouter avec ${selectedVoice.name}` : 'Écouter le dialogue',
      disabled: charCount === 0 || overLimit,
      action: () => props.onGenerate(),
    };
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex flex-1 flex-col gap-[18px] px-5 pt-3">
        <header className="flex items-center justify-between">
          <h1 className="font-display text-[34px] font-bold tracking-tight">Créer</h1>
          <button
            type="button"
            onClick={props.onOpenSettings}
            aria-label="Réglages"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-surface"
          >
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        {isOffline && (
          <p role="status" className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3 text-[14px] text-soft">
            <WifiOff className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            Pas de réseau : tu peux écrire et écouter ta bibliothèque, la génération reprendra en ligne.
          </p>
        )}

        <div role="tablist" aria-label="Mode" className="grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1">
          {(['solo', 'dialogue'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => props.onChangeMode(id)}
              className={`h-10 rounded-xl text-[14px] font-semibold ${mode === id ? 'bg-line text-ink' : 'text-muted'}`}
            >
              {id === 'solo' ? 'Une voix' : 'Dialogue'}
            </button>
          ))}
        </div>

        {mode === 'solo' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void replaceFromClipboard(false)}
              className="flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-surface text-[14px] font-semibold"
            >
              <ClipboardPaste className="h-[18px] w-[18px]" aria-hidden="true" />
              Coller un texte
            </button>
            <button
              type="button"
              onClick={() => void replaceFromClipboard(true)}
              disabled={isGenerating || isOffline}
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-[14px] font-bold text-ground disabled:opacity-40"
            >
              <Bars values={[0.5, 1, 0.7]} height={14} barWidth={3} />
              Coller et écouter
            </button>
          </div>
        )}

        <section aria-label="Texte" className="flex flex-col gap-2.5 rounded-[22px] bg-surface px-[18px] pb-2 pt-[18px]">
          <label htmlFor="draft-title" className="sr-only">
            Titre
          </label>
          <input
            id="draft-title"
            type="text"
            value={props.title}
            onChange={(e) => props.onChangeTitle(e.target.value)}
            placeholder="Titre"
            className="font-display w-full bg-transparent text-[19px] font-semibold"
          />

          {mode === 'solo' ? (
            <>
              <label htmlFor="solo-text" className="sr-only">
                Texte à lire
              </label>
              <AutoTextarea
                id="solo-text"
                value={soloText}
                onChange={(e) => props.onChangeSoloText(e.target.value)}
                minHeight={150}
                inputRef={(el) => {
                  soloRef.current = el;
                }}
                placeholder="Écris ou colle ton texte ici. La ponctuation guide les pauses."
                className="w-full resize-none bg-transparent text-[16px] leading-[1.55] text-soft"
              />
            </>
          ) : (
            <div className="flex flex-col gap-3.5 pt-1">
              <div className="grid grid-cols-2 gap-2.5">
                {([0, 1] as const).map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => props.onEditSpeaker(idx)}
                    className="flex h-16 items-center gap-2.5 rounded-[18px] bg-raised px-3 text-left"
                  >
                    <Cover voice={speakers[idx].voiceName} size={40} />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-[15px] font-semibold">
                        {speakers[idx].name || `Voix ${idx + 1}`}
                      </span>
                      <span className="truncate text-[12px] text-muted">Voix {speakers[idx].voiceName}</span>
                    </span>
                  </button>
                ))}
              </div>

              {turns.map((turn, index) => {
                const sp = speakers[turn.speakerIndex];
                const right = turn.speakerIndex === 1;
                const focused = focusedTurn === turn.id;
                return (
                  <div key={turn.id} className={`flex flex-col gap-1.5 ${right ? 'items-end' : 'items-start'}`}>
                    <button
                      type="button"
                      onClick={() => updateTurn(turn.id, { speakerIndex: right ? 0 : 1 })}
                      aria-label={`Réplique de ${sp.name}. Changer d’intervenant`}
                      className="-my-2 flex h-11 items-center gap-1.5 text-[12px] font-semibold text-muted"
                    >
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ background: voiceColor(sp.voiceName) }}
                      />
                      {sp.name || `Voix ${turn.speakerIndex + 1}`}
                      <Repeat2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <AutoTextarea
                      value={turn.text}
                      onChange={(e) => updateTurn(turn.id, { text: e.target.value })}
                      onFocus={() => setFocusedTurn(turn.id)}
                      inputRef={(el) => {
                        turnRefs.current[turn.id] = el;
                      }}
                      aria-label={`Réplique ${index + 1}, ${sp.name}`}
                      placeholder={`Ce que dit ${sp.name || 'cette voix'}…`}
                      className={`w-[88%] resize-none px-4 py-3 text-[16px] leading-[1.45] ${
                        right
                          ? 'rounded-[20px] rounded-br-md bg-line'
                          : 'rounded-[20px] rounded-bl-md bg-raised'
                      }`}
                    />
                    {focused && (
                      <div className="no-scrollbar -mx-[18px] flex max-w-[calc(100%+36px)] items-center gap-2 overflow-x-auto px-[18px]">
                        {VOCAL_CUES.map((cue) => (
                          <button
                            key={cue.token}
                            type="button"
                            onClick={() => insertCue(turn.id, cue.token)}
                            className="h-11 shrink-0 rounded-full border border-line px-3.5 text-[13px] font-medium"
                          >
                            {cue.label}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => moveTurn(index, -1)}
                          disabled={index === 0}
                          aria-label="Monter la réplique"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line disabled:opacity-30"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTurn(index, 1)}
                          disabled={index === turns.length - 1}
                          aria-label="Descendre la réplique"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line disabled:opacity-30"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTurn(turn.id)}
                          aria-label="Supprimer la réplique"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={addTurn}
                className="flex h-12 items-center justify-center gap-2 rounded-full border border-dashed border-[#4A4A52] text-[14px] font-semibold"
              >
                <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
                Réplique de {nextSpeaker.name || 'la voix suivante'}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-[13px] text-muted">
            <span className={overLimit ? 'font-semibold text-danger' : undefined}>
              {charCount === 0
                ? 'Jusqu’à 5 000 caractères'
                : overLimit
                  ? `${(charCount - MAX_CHARS).toLocaleString('fr-FR')} caractères en trop`
                  : mode === 'solo'
                    ? `${countWords(activeText).toLocaleString('fr-FR')} mots · environ ${formatEstimate(estimate)}`
                    : `${filledTurns} réplique${filledTurns > 1 ? 's' : ''} · environ ${formatEstimate(estimate)}`}
            </span>
            <span className="flex shrink-0">
              {mode === 'solo' && undo && (
                <button type="button" onClick={restoreUndo} className="h-11 px-2 text-[13px] font-semibold text-accent">
                  Annuler
                </button>
              )}
              {mode === 'solo' && !undo && soloText.length > 0 && (
                <button type="button" onClick={eraseSolo} className="h-11 px-2 text-[13px] font-semibold text-ink">
                  Effacer
                </button>
              )}
              <button type="button" onClick={() => setShowExamples(true)} className="h-11 px-2 text-[13px] font-semibold text-ink">
                Plus
              </button>
            </span>
          </div>
        </section>

        {mode === 'solo' && (
          <>
            <section aria-label="Voix" className="flex flex-col gap-2.5">
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold">Voix</h2>
                <button type="button" onClick={props.onOpenVoices} className="-my-3 h-11 text-[13px] font-semibold text-muted">
                  Tout voir
                </button>
              </div>
              <div className="no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5 py-1.5">
                {carousel.map((voice) => {
                  const selected = voice.name === selectedVoice.name;
                  return (
                    <button
                      key={voice.name}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => props.onChangeSoloVoice(voice.name)}
                      className={`flex w-[76px] shrink-0 flex-col items-center gap-2 text-[13px] font-semibold ${
                        selected ? 'text-ink' : 'text-muted'
                      }`}
                    >
                      <Cover
                        voice={voice.name}
                        size={72}
                        className={selected ? 'shadow-[0_0_0_3px_#0D0D0F,0_0_0_5px_#D4FF3A]' : ''}
                      />
                      <span className="max-w-full truncate">{voice.name}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 text-[13px] leading-snug text-muted">
                  <span className="font-semibold text-ink">{selectedVoice.name}</span> · {selectedVoice.tone.toLowerCase()}
                </p>
                <button
                  type="button"
                  onClick={() => props.onPreviewVoice(selectedVoice.name)}
                  className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 text-[13px] font-semibold"
                >
                  {previewHere === 'loading' ? (
                    <Bars values={[0.5, 1, 0.7]} height={14} barWidth={3} color="#F5F5F3" pulse />
                  ) : previewHere === 'playing' ? (
                    <Pause className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                  )}
                  Extrait
                </button>
              </div>
            </section>

            <section aria-label="Ton" className="flex flex-col gap-2.5">
              <h2 className="text-[15px] font-semibold">Ton</h2>
              <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
                {STYLE_PRESETS.map((preset) => (
                  <Chip
                    key={preset.id}
                    selected={!showCustom && soloStyle === preset.prompt}
                    onClick={() => {
                      setCustomStyle(false);
                      props.onChangeSoloStyle(preset.prompt);
                    }}
                  >
                    {preset.label}
                  </Chip>
                ))}
                <Chip selected={showCustom} onClick={() => setCustomStyle(true)}>
                  Sur mesure
                </Chip>
              </div>
              {showCustom && (
                <>
                  <label htmlFor="custom-style" className="sr-only">
                    Décris le ton
                  </label>
                  <input
                    id="custom-style"
                    type="text"
                    value={soloStyle}
                    onChange={(e) => props.onChangeSoloStyle(e.target.value)}
                    placeholder="Décris le ton : calme, posé, souriant…"
                    className="h-12 rounded-2xl border border-line bg-surface px-4 text-[16px]"
                  />
                </>
              )}
            </section>
          </>
        )}
      </div>

      <div className="sticky bottom-0 flex flex-col gap-3 bg-ground px-5 pb-3 pt-4">
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 text-[14px]">
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-danger">{error.message}</span>
              {error.detail && <span className="break-words text-[12px] leading-snug text-muted">Réponse de Google : {error.detail}</span>}
            </span>
            {error.needsKey && (
              <button type="button" onClick={props.onOpenKey} className="h-11 shrink-0 px-2 text-[13px] font-semibold">
                Corriger
              </button>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={cta.action}
          disabled={cta.disabled}
          className={`font-display flex h-[58px] w-full items-center justify-center gap-2.5 rounded-full text-[17px] font-bold ${
            cta.disabled && !isGenerating ? 'bg-raised text-muted' : 'bg-accent text-ground'
          }`}
        >
          <Bars
            values={[0.5, 0.9, 0.6, 1, 0.4]}
            height={20}
            barWidth={3}
            color={cta.disabled && !isGenerating ? '#A1A1A8' : '#0D0D0F'}
            pulse={isGenerating}
          />
          {cta.label}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,text/plain,text/markdown"
        onChange={(e) => void handleImport(e)}
        className="hidden"
      />

      {showExamples && (
        <Sheet title="Plus" onClose={() => setShowExamples(false)}>
          <p className="pb-1 pt-2 text-[13px] font-semibold text-muted">Partir d’un exemple</p>
          {(mode === 'solo' ? SOLO_TEMPLATES : DIALOGUE_TEMPLATES).map((tpl) => (
            <SheetAction
              key={tpl.id}
              icon={<Sparkles className="h-[18px] w-[18px]" aria-hidden="true" />}
              label={tpl.label}
              hint={tpl.title}
              onClick={() => {
                if (mode === 'solo') props.onApplySoloTemplate(tpl.id);
                else props.onApplyDialogueTemplate(tpl.id);
                setShowExamples(false);
              }}
            />
          ))}
          <p className="pb-1 pt-4 text-[13px] font-semibold text-muted">Autres</p>
          <SheetAction
            icon={<FileUp className="h-[18px] w-[18px]" aria-hidden="true" />}
            label="Importer un fichier texte"
            hint=".txt ou .md, lu avec une seule voix"
            onClick={() => fileInputRef.current?.click()}
          />
          <SheetAction
            icon={<Eraser className="h-[18px] w-[18px]" aria-hidden="true" />}
            label="Tout effacer"
            danger
            onClick={() => {
              props.onClear();
              setShowExamples(false);
            }}
          />
        </Sheet>
      )}
    </div>
  );
}
