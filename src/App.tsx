import { useCallback, useEffect, useRef, useState } from 'react';
import { CreateView, type PreviewState } from './components/CreateView';
import { SettingsSheet, Welcome } from './components/KeyScreens';
import { LibraryView } from './components/LibraryView';
import { MiniPlayer, PlayerScreen } from './components/Player';
import { SpeakerSheet } from './components/SpeakerSheet';
import { TabBar } from './components/TabBar';
import { Toast } from './components/Toast';
import { VoicesView } from './components/VoicesView';
import { DIALOGUE_TEMPLATES, SOLO_TEMPLATES, STYLE_PRESETS } from './data/voices';
import { extractAudioMetadata } from './lib/audioUtils';
import {
  cacheVoicePreview,
  deleteRecording,
  getCachedVoicePreview,
  listRecordings,
  saveRecording,
  updateRecordingTitle,
} from './lib/offlineDb';
import { cleanKey, getApiKey, setApiKey } from './lib/settings';
import { shareOrDownload } from './lib/share';
import { generateDialogue, generatePreview, generateSolo, TtsError } from './lib/tts';
import type {
  ActiveTrack,
  AppView,
  DialogueSpeaker,
  DialogueTurn,
  SavedAudioItem,
  ScriptPayload,
  StudioMode,
  ToastNotice,
} from './types/tts';

const PLAYBACK_RATES = [1, 1.25, 1.5, 0.75] as const;
const DRAFT_KEY = 'voixclaire.draft';
const SKIP_WELCOME_KEY = 'voixclaire.skipWelcome';

interface Draft {
  mode: StudioMode;
  title: string;
  soloText: string;
  soloVoice: string;
  soloStyle: string;
  speakers: [DialogueSpeaker, DialogueSpeaker];
  turns: DialogueTurn[];
}

function defaultDraft(): Draft {
  const solo = SOLO_TEMPLATES[0];
  const dialogue = DIALOGUE_TEMPLATES[0];
  return {
    mode: 'solo',
    title: solo.title,
    soloText: solo.text,
    soloVoice: solo.voiceName,
    soloStyle: STYLE_PRESETS[0].prompt,
    speakers: [{ ...dialogue.speakers[0] }, { ...dialogue.speakers[1] }],
    turns: dialogue.turns.map((t) => ({ ...t })),
  };
}

function loadDraft(): Draft {
  const fallback = defaultDraft();
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<Draft>;
    if (!Array.isArray(saved.speakers) || saved.speakers.length !== 2 || !Array.isArray(saved.turns)) return fallback;
    return { ...fallback, ...saved } as Draft;
  } catch {
    return fallback;
  }
}

function readFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/** Un court silence, joué au premier toucher pour qu'iOS autorise ensuite la lecture automatique. */
let silentUrl: string | null = null;
function getSilentUrl(): string {
  if (silentUrl) return silentUrl;
  const samples = 400;
  const view = new DataView(new ArrayBuffer(44 + samples));
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  ascii(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  ascii(36, 'data');
  view.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) view.setUint8(44 + i, 128);
  silentUrl = URL.createObjectURL(new Blob([view.buffer], { type: 'audio/wav' }));
  return silentUrl;
}

function primeAudio(el: HTMLAudioElement | null): void {
  if (!el || el.dataset.unlocked) return;
  el.dataset.priming = '1';
  el.src = getSilentUrl();
  el.play()
    .then(() => {
      el.dataset.unlocked = '1';
    })
    .catch(() => {
      // la lecture démarrera au prochain toucher sur Lire
    });
}

export default function App() {
  const [initialDraft] = useState(loadDraft);
  const [view, setView] = useState<AppView>('studio');
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);
  const [apiKey, setApiKeyState] = useState(getApiKey);
  const [welcomeSkipped, setWelcomeSkipped] = useState(() => readFlag(SKIP_WELCOME_KEY));
  const [showSettings, setShowSettings] = useState(false);

  const [mode, setMode] = useState<StudioMode>(initialDraft.mode);
  const [title, setTitle] = useState(initialDraft.title);
  const [soloText, setSoloText] = useState(initialDraft.soloText);
  const [soloVoice, setSoloVoice] = useState(initialDraft.soloVoice);
  const [soloStyle, setSoloStyle] = useState(initialDraft.soloStyle);
  const [speakers, setSpeakers] = useState<[DialogueSpeaker, DialogueSpeaker]>(initialDraft.speakers);
  const [turns, setTurns] = useState<DialogueTurn[]>(initialDraft.turns);
  const [editingSpeaker, setEditingSpeaker] = useState<0 | 1 | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<{ message: string; needsKey: boolean; detail?: string } | null>(null);

  const [recordings, setRecordings] = useState<SavedAudioItem[]>([]);
  const [isLibraryLoading, setIsLibraryLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [preview, setPreview] = useState<PreviewState | null>(null);
  const previewRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const previewToken = useRef(0);

  const [activeTrack, setActiveTrack] = useState<ActiveTrack | null>(null);
  const [showPlayer, setShowPlayer] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rateIndex, setRateIndex] = useState(0);
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  const [toast, setToast] = useState<ToastNotice | null>(null);
  const toastTimer = useRef<number | null>(null);

  const notify = useCallback((kind: ToastNotice['kind'], message: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: String(Date.now()), kind, message });
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const goTo = useCallback((next: AppView) => {
    setView(next);
    mainRef.current?.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const online = () => setIsOffline(false);
    const offline = () => setIsOffline(true);
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => {
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    listRecordings()
      .then((list) => {
        if (alive) setRecordings(list);
      })
      .catch(() => {
        if (alive) notify('error', 'La bibliothèque n’a pas pu être ouverte sur cet appareil.');
      })
      .finally(() => {
        if (alive) setIsLibraryLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [notify]);

  // Le brouillon survit à la fermeture de l'app.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const draft: Draft = { mode, title, soloText, soloVoice, soloStyle, speakers, turns };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      } catch {
        // stockage plein ou indisponible : le brouillon reste en mémoire
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [mode, title, soloText, soloVoice, soloStyle, speakers, turns]);

  const stopPreview = useCallback(() => {
    previewToken.current += 1;
    const el = previewRef.current;
    if (el && !el.paused) el.pause();
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreview(null);
  }, []);

  const handlePreviewVoice = useCallback(
    async (voiceName: string) => {
      if (preview?.voice === voiceName) {
        stopPreview();
        return;
      }
      stopPreview();
      const token = previewToken.current;
      const el = previewRef.current;
      primeAudio(el);
      audioRef.current?.pause();
      setPreview({ voice: voiceName, status: 'loading' });
      try {
        let blob = await getCachedVoicePreview(voiceName);
        if (!blob) {
          if (!navigator.onLine) throw new TtsError('network', `L’extrait de ${voiceName} demande une connexion la première fois.`);
          blob = await generatePreview(apiKey, voiceName);
          void cacheVoicePreview(voiceName, blob);
        }
        if (token !== previewToken.current || !el) return;
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        delete el.dataset.priming;
        el.src = url;
        await el.play();
        el.dataset.unlocked = '1';
        if (token === previewToken.current) setPreview({ voice: voiceName, status: 'playing' });
      } catch (err) {
        if (token !== previewToken.current) return;
        setPreview(null);
        if (err instanceof TtsError) {
          notify('error', err.message);
          if (err.detail) setError({ message: err.message, needsKey: err.kind === 'key', detail: err.detail });
        } else {
          notify('info', 'Touche à nouveau pour lancer l’extrait.');
        }
      }
    },
    [apiKey, notify, preview?.voice, stopPreview],
  );

  const loadTrack = useCallback(
    (next: ActiveTrack, autoPlay: boolean) => {
      setActiveTrack((prev) => {
        if (prev?.objectUrl && prev.objectUrl !== next.objectUrl) URL.revokeObjectURL(prev.objectUrl);
        return next;
      });
      setCurrentTime(0);
      setDuration(next.durationSec);
      const el = audioRef.current;
      if (!el) return;
      delete el.dataset.priming;
      el.src = next.objectUrl;
      el.playbackRate = PLAYBACK_RATES[rateIndex];
      el.load();
      if (autoPlay) {
        el.play()
          .then(() => {
            el.dataset.unlocked = '1';
          })
          .catch(() => setIsPlaying(false));
      }
    },
    [rateIndex],
  );

  const handleGenerate = useCallback(async (override?: { text: string; title: string }) => {
    setError(null);
    stopPreview();
    if (!navigator.onLine) {
      setError({ message: 'Pas de connexion. Ta bibliothèque reste disponible hors ligne.', needsKey: false });
      return;
    }
    primeAudio(audioRef.current);
    setIsGenerating(true);
    try {
      let blob: Blob;
      let scriptPayload: ScriptPayload;
      let textPreview: string;
      let voiceSummary: string;
      let styleSummary: string;

      if (mode === 'solo') {
        const text = (override?.text ?? soloText).trim();
        const style = soloStyle.trim();
        blob = await generateSolo(apiKey, text, soloVoice, style);
        scriptPayload = { mode: 'solo', text, voiceName: soloVoice, style };
        textPreview = text.slice(0, 180);
        voiceSummary = soloVoice;
        styleSummary = style || 'Naturel';
      } else {
        const validTurns = turns.filter((t) => t.text.trim());
        blob = await generateDialogue(apiKey, speakers, validTurns);
        scriptPayload = {
          mode: 'dialogue',
          speakers: [{ ...speakers[0] }, { ...speakers[1] }],
          turns: validTurns.map((t) => ({ ...t })),
        };
        textPreview = validTurns
          .map((t) => `${speakers[t.speakerIndex].name} : ${t.text}`)
          .join(' — ')
          .slice(0, 180);
        voiceSummary = `${speakers[0].name || speakers[0].voiceName} & ${speakers[1].name || speakers[1].voiceName}`;
        styleSummary = `${speakers[0].voiceName} / ${speakers[1].voiceName}`;
      }

      const meta = await extractAudioMetadata(blob);
      const track: ActiveTrack = {
        id: `track-${Date.now()}`,
        savedId: null,
        title:
          (override?.title ?? title).trim() ||
          (mode === 'solo' ? `Lecture de ${soloVoice}` : `${speakers[0].name} et ${speakers[1].name}`),
        mode,
        textPreview,
        scriptPayload,
        voiceSummary,
        styleSummary,
        durationSec: meta.durationSec,
        sizeBytes: blob.size,
        peaks: meta.peaks,
        audioBlob: blob,
        objectUrl: URL.createObjectURL(blob),
      };
      setQueueIds([]);
      loadTrack(track, true);
      setShowPlayer(true);
    } catch (err) {
      const ttsError = err instanceof TtsError ? err : new TtsError('other', 'La voix n’a pas pu être générée. Réessaie dans un instant.');
      setError({ message: ttsError.message, needsKey: ttsError.kind === 'key', detail: ttsError.detail });
      const el = audioRef.current;
      if (el?.dataset.priming) {
        delete el.dataset.priming;
        if (activeTrack) el.src = activeTrack.objectUrl;
      }
    } finally {
      setIsGenerating(false);
    }
  }, [activeTrack, apiKey, loadTrack, mode, soloStyle, soloText, soloVoice, speakers, stopPreview, title, turns]);

  const handleSave = useCallback(async () => {
    if (!activeTrack || activeTrack.savedId || isSaving) return;
    setIsSaving(true);
    try {
      const savedId = 'randomUUID' in crypto ? crypto.randomUUID() : `rec-${Date.now()}`;
      const { id: _id, savedId: _saved, objectUrl: _url, ...rest } = activeTrack;
      const item: SavedAudioItem = { ...rest, id: savedId, createdAt: Date.now() };
      await saveRecording(item);
      setRecordings((prev) => [item, ...prev]);
      setActiveTrack((prev) => (prev ? { ...prev, savedId } : null));
      notify('success', 'Enregistré dans ta bibliothèque.');
    } catch {
      notify('error', 'L’enregistrement a échoué. L’espace de stockage est peut-être plein.');
    } finally {
      setIsSaving(false);
    }
  }, [activeTrack, isSaving, notify]);

  const playSaved = useCallback(
    (item: SavedAudioItem, keepQueue = false) => {
      stopPreview();
      if (!keepQueue) setQueueIds([]);
      const el = audioRef.current;
      if (activeTrack?.savedId === item.id && el) {
        if (el.paused) el.play().catch(() => setIsPlaying(false));
        else el.pause();
        return;
      }
      const { createdAt: _createdAt, ...rest } = item;
      loadTrack({ ...rest, savedId: item.id, objectUrl: URL.createObjectURL(item.audioBlob) }, true);
    },
    [activeTrack?.savedId, loadTrack, stopPreview],
  );

  const handlePlayAll = useCallback(
    (items: SavedAudioItem[]) => {
      if (queueIds.length > 0) {
        setQueueIds([]);
        return;
      }
      if (items.length === 0) return;
      setQueueIds(items.map((i) => i.id));
      const el = audioRef.current;
      if (activeTrack?.savedId === items[0].id && el) {
        el.currentTime = 0;
        el.play().catch(() => setIsPlaying(false));
      } else {
        playSaved(items[0], true);
      }
    },
    [activeTrack?.savedId, playSaved, queueIds.length],
  );

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    if (queueIds.length === 0 || !activeTrack?.savedId) return;
    const nextId = queueIds[queueIds.indexOf(activeTrack.savedId) + 1];
    const nextItem = nextId ? recordings.find((r) => r.id === nextId) : undefined;
    if (nextItem) playSaved(nextItem, true);
    else setQueueIds([]);
  }, [activeTrack?.savedId, playSaved, queueIds, recordings]);

  const handleRename = useCallback(
    async (id: string, nextTitle: string) => {
      try {
        await updateRecordingTitle(id, nextTitle);
        setRecordings((prev) => prev.map((item) => (item.id === id ? { ...item, title: nextTitle } : item)));
        setActiveTrack((prev) => (prev && prev.savedId === id ? { ...prev, title: nextTitle } : prev));
      } catch {
        notify('error', 'Le titre n’a pas pu être modifié.');
      }
    },
    [notify],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await deleteRecording(id);
        setRecordings((prev) => prev.filter((item) => item.id !== id));
        setActiveTrack((prev) => (prev && prev.savedId === id ? { ...prev, savedId: null } : prev));
        setQueueIds((prev) => prev.filter((queued) => queued !== id));
        notify('info', 'Enregistrement supprimé.');
      } catch {
        notify('error', 'La suppression a échoué.');
      }
    },
    [notify],
  );

  const openInCreate = useCallback(
    (source: { title: string; scriptPayload: ScriptPayload }) => {
      setTitle(source.title);
      if (source.scriptPayload.mode === 'solo') {
        setMode('solo');
        setSoloText(source.scriptPayload.text);
        setSoloVoice(source.scriptPayload.voiceName);
        setSoloStyle(source.scriptPayload.style);
      } else {
        setMode('dialogue');
        setSpeakers([{ ...source.scriptPayload.speakers[0] }, { ...source.scriptPayload.speakers[1] }]);
        setTurns(source.scriptPayload.turns.map((t) => ({ ...t })));
      }
      setError(null);
      setShowPlayer(false);
      goTo('studio');
    },
    [goTo],
  );

  const handleShare = useCallback(
    async (blob: Blob, shareTitle: string) => {
      const result = await shareOrDownload(blob, shareTitle);
      if (result === 'downloaded') notify('success', 'Fichier audio téléchargé.');
    },
    [notify],
  );

  const handleClear = useCallback(() => {
    setError(null);
    setTitle('');
    if (mode === 'solo') {
      setSoloText('');
    } else {
      const stamp = Date.now();
      setTurns([
        { id: `turn-${stamp}-1`, speakerIndex: 0, text: '' },
        { id: `turn-${stamp}-2`, speakerIndex: 1, text: '' },
      ]);
    }
  }, [mode]);

  const applySoloTemplate = useCallback((id: string) => {
    const tpl = SOLO_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setTitle(tpl.title);
    setSoloVoice(tpl.voiceName);
    setSoloStyle(tpl.style);
    setSoloText(tpl.text);
  }, []);

  const applyDialogueTemplate = useCallback((id: string) => {
    const tpl = DIALOGUE_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setTitle(tpl.title);
    setSpeakers([{ ...tpl.speakers[0] }, { ...tpl.speakers[1] }]);
    setTurns(tpl.turns.map((t) => ({ ...t })));
  }, []);

  const handleChangeMode = useCallback(
    (next: StudioMode) => {
      setMode(next);
      setError(null);
      if (next === 'dialogue' && title === SOLO_TEMPLATES[0].title) setTitle(DIALOGUE_TEMPLATES[0].title);
      else if (next === 'solo' && title === DIALOGUE_TEMPLATES[0].title) setTitle(SOLO_TEMPLATES[0].title);
    },
    [title],
  );

  const togglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el || !activeTrack) return;
    stopPreview();
    if (el.paused) {
      el.play()
        .then(() => {
          el.dataset.unlocked = '1';
        })
        .catch(() => setIsPlaying(false));
    } else {
      el.pause();
    }
  }, [activeTrack, stopPreview]);

  const seek = useCallback((timeSec: number) => {
    const el = audioRef.current;
    if (!el) return;
    el.currentTime = timeSec;
    setCurrentTime(timeSec);
  }, []);

  const skip = useCallback(
    (delta: number) => {
      const el = audioRef.current;
      if (!el) return;
      const max = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : duration;
      seek(Math.max(0, Math.min(max, el.currentTime + delta)));
    },
    [duration, seek],
  );

  const cycleSpeed = useCallback(() => {
    const next = (rateIndex + 1) % PLAYBACK_RATES.length;
    setRateIndex(next);
    if (audioRef.current) audioRef.current.playbackRate = PLAYBACK_RATES[next];
  }, [rateIndex]);

  // Commandes de l'écran verrouillé et des écouteurs.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    if (!activeTrack) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: activeTrack.title,
      artist: activeTrack.voiceSummary.replace(' & ', ' et '),
      album: 'VoixClaire',
      artwork: [{ src: new URL('./icons/icon-512.png', document.baseURI).href, sizes: '512x512', type: 'image/png' }],
    });
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // action non gérée par ce navigateur
      }
    };
    set('play', () => void audioRef.current?.play());
    set('pause', () => audioRef.current?.pause());
    set('seekbackward', () => skip(-10));
    set('seekforward', () => skip(10));
  }, [activeTrack, skip]);

  const saveKey = useCallback(
    (rawKey: string) => {
      const key = cleanKey(rawKey);
      setApiKey(key);
      setApiKeyState(key);
      setError(null);
      notify('success', 'Clé enregistrée sur cet appareil.');
    },
    [notify],
  );

  const total = duration > 0 ? duration : (activeTrack?.durationSec ?? 0);
  const showWelcome = !apiKey && !welcomeSkipped;

  return (
    <div className="mx-auto flex h-full max-w-[480px] flex-col bg-ground sm:border-x sm:border-line">
      <div className="shrink-0" style={{ height: 'max(env(safe-area-inset-top), 8px)' }} />
      <main ref={mainRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        {view === 'studio' && (
          <CreateView
            mode={mode}
            onChangeMode={handleChangeMode}
            title={title}
            onChangeTitle={setTitle}
            soloText={soloText}
            onChangeSoloText={setSoloText}
            soloVoice={soloVoice}
            onChangeSoloVoice={setSoloVoice}
            soloStyle={soloStyle}
            onChangeSoloStyle={setSoloStyle}
            speakers={speakers}
            turns={turns}
            onChangeTurns={setTurns}
            onEditSpeaker={setEditingSpeaker}
            onApplySoloTemplate={applySoloTemplate}
            onApplyDialogueTemplate={applyDialogueTemplate}
            onClear={handleClear}
            isGenerating={isGenerating}
            isOffline={isOffline}
            hasKey={Boolean(apiKey)}
            error={error}
            preview={preview}
            onPreviewVoice={(v) => void handlePreviewVoice(v)}
            onGenerate={(override) => void handleGenerate(override)}
            onPrimeAudio={() => primeAudio(audioRef.current)}
            onOpenVoices={() => goTo('voices')}
            onOpenSettings={() => setShowSettings(true)}
            onOpenKey={() => setShowSettings(true)}
            onNotify={notify}
          />
        )}
        {view === 'voices' && (
          <VoicesView
            selectedVoice={soloVoice}
            speakers={speakers}
            preview={preview}
            onPreviewVoice={(v) => void handlePreviewVoice(v)}
            onUseSolo={(voiceName) => {
              setSoloVoice(voiceName);
              setMode('solo');
              goTo('studio');
              notify('info', `${voiceName} lira ton texte.`);
            }}
            onUseForSpeaker={(voiceName, index) => {
              setSpeakers((prev) => {
                const next: [DialogueSpeaker, DialogueSpeaker] = [{ ...prev[0] }, { ...prev[1] }];
                next[index] = { ...next[index], voiceName };
                return next;
              });
              setMode('dialogue');
              goTo('studio');
              notify('info', `${voiceName} prête sa voix à ${speakers[index].name || `la voix ${index + 1}`}.`);
            }}
          />
        )}
        {view === 'library' && (
          <LibraryView
            items={recordings}
            isLoading={isLibraryLoading}
            activeSavedId={activeTrack?.savedId ?? null}
            isPlaying={isPlaying}
            isQueueActive={queueIds.length > 0}
            onPlayItem={(item) => playSaved(item)}
            onPlayAll={handlePlayAll}
            onRename={handleRename}
            onDelete={handleDelete}
            onEdit={openInCreate}
            onShare={(item) => void handleShare(item.audioBlob, item.title)}
            onGoCreate={() => goTo('studio')}
          />
        )}
      </main>

      {activeTrack && (
        <MiniPlayer
          track={activeTrack}
          isPlaying={isPlaying}
          progress={total > 0 ? Math.min(1, currentTime / total) : 0}
          onTogglePlay={togglePlay}
          onOpen={() => setShowPlayer(true)}
        />
      )}
      <TabBar active={view} onSelect={goTo} />

      <audio
        ref={audioRef}
        playsInline
        preload="auto"
        onPlay={(e) => {
          if (!e.currentTarget.dataset.priming) setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={(e) => {
          if (!e.currentTarget.dataset.priming) handleEnded();
        }}
        onTimeUpdate={(e) => {
          if (!e.currentTarget.dataset.priming) setCurrentTime(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (!el.dataset.priming && Number.isFinite(el.duration)) setDuration(el.duration);
        }}
      />
      <audio
        ref={previewRef}
        playsInline
        onEnded={(e) => {
          if (!e.currentTarget.dataset.priming) setPreview(null);
        }}
      />

      {activeTrack && showPlayer && (
        <PlayerScreen
          track={activeTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          playbackRate={PLAYBACK_RATES[rateIndex]}
          isSaving={isSaving}
          onClose={() => setShowPlayer(false)}
          onTogglePlay={togglePlay}
          onSeek={seek}
          onSkip={skip}
          onCycleSpeed={cycleSpeed}
          onSave={() => void handleSave()}
          onEdit={() => openInCreate(activeTrack)}
          onShare={() => void handleShare(activeTrack.audioBlob, activeTrack.title)}
        />
      )}

      {editingSpeaker !== null && (
        <SpeakerSheet
          index={editingSpeaker}
          speaker={speakers[editingSpeaker]}
          preview={preview}
          onChange={(patch) =>
            setSpeakers((prev) => {
              const next: [DialogueSpeaker, DialogueSpeaker] = [{ ...prev[0] }, { ...prev[1] }];
              next[editingSpeaker] = { ...next[editingSpeaker], ...patch };
              return next;
            })
          }
          onPreviewVoice={(v) => void handlePreviewVoice(v)}
          onClose={() => setEditingSpeaker(null)}
        />
      )}

      {showWelcome && (
        <Welcome
          onSave={saveKey}
          onSkip={() => {
            setWelcomeSkipped(true);
            try {
              localStorage.setItem(SKIP_WELCOME_KEY, '1');
            } catch {
              // la visite libre vaudra pour cette session
            }
          }}
          onNotify={(message) => notify('info', message)}
        />
      )}

      {showSettings && (
        <SettingsSheet
          hasKey={Boolean(apiKey)}
          currentKey={apiKey}
          onSaveKey={saveKey}
          onRemoveKey={() => {
            setApiKey('');
            setApiKeyState('');
            notify('info', 'Clé retirée de cet appareil.');
          }}
          onClose={() => setShowSettings(false)}
          onNotify={(message) => notify('info', message)}
        />
      )}

      <Toast notice={toast} />
    </div>
  );
}
