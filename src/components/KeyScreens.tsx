import { useState } from 'react';
import { KeyRound, Smartphone, Trash2 } from 'lucide-react';
import { cleanKey, keyFingerprint } from '../lib/settings';
import { checkKey, TtsError } from '../lib/tts';
import { voiceBars } from '../lib/voiceLook';
import { Bars } from './Cover';
import { Sheet, SheetAction } from './Sheet';

const KEY_URL = 'https://aistudio.google.com/apikey';

function KeyField({ value, onChange, onNotify }: { value: string; onChange: (v: string) => void; onNotify: (m: string) => void }) {
  const paste = async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) onChange(text);
    } catch {
      onNotify('Appuie longuement dans le champ puis choisis « Coller ».');
    }
  };
  return (
    <div className="flex h-14 items-center gap-2 rounded-[18px] border border-line bg-surface pl-4 pr-1.5">
      <label htmlFor="gemini-key" className="sr-only">
        Clé Gemini
      </label>
      <input
        id="gemini-key"
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ta clé Gemini"
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        className="min-w-0 flex-1 bg-transparent text-[16px]"
      />
      <button type="button" onClick={() => void paste()} className="h-11 shrink-0 rounded-[14px] bg-raised px-4 text-[14px] font-semibold">
        Coller
      </button>
    </div>
  );
}

/** Vérifie la clé auprès de Google avant de l'enregistrer. */
function useKeyCheck(onValid: (key: string) => void) {
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<{ message: string; detail?: string; key: string } | null>(null);
  const submit = async (raw: string) => {
    const key = cleanKey(raw);
    setChecking(true);
    setProblem(null);
    try {
      await checkKey(key);
      onValid(key);
    } catch (err) {
      if (err instanceof TtsError && err.kind === 'network') onValid(key);
      else if (err instanceof TtsError) setProblem({ message: err.message, detail: err.detail, key });
      else onValid(key);
    } finally {
      setChecking(false);
    }
  };
  return { checking, problem, submit };
}

function KeyProblem({ problem }: { problem: { message: string; detail?: string; key: string } }) {
  return (
    <div role="alert" className="flex flex-col gap-1 rounded-2xl bg-raised px-4 py-3 text-[13px] leading-snug">
      <span className="font-semibold text-danger">{problem.message}</span>
      <span className="text-soft">Clé reçue : {keyFingerprint(problem.key)}</span>
      <span className="text-muted">
        Dans AI Studio, ouvre la clé et utilise le bouton de copie : la liste n’en montre qu’un extrait.
      </span>
      {problem.detail && <span className="break-words text-muted">Réponse de Google : {problem.detail}</span>}
    </div>
  );
}

interface WelcomeProps {
  onSave: (key: string) => void;
  onSkip: () => void;
  onNotify: (message: string) => void;
}

const TILES = [
  { color: '#8B6CFF', voice: 'Charon', rotate: -8, left: 0 },
  { color: '#FF6B4A', voice: 'Kore', rotate: 4, left: 92 },
  { color: '#FFC533', voice: 'Puck', rotate: -3, left: 186 },
];

/** Première ouverture : on relie l'app à la clé Gemini de la personne. */
export function Welcome({ onSave, onSkip, onNotify }: WelcomeProps) {
  const [value, setValue] = useState('');
  const { checking, problem, submit } = useKeyCheck(onSave);
  const ready = value.trim().length >= 20 && !checking;
  return (
    <div className="fixed inset-0 z-30 flex justify-center bg-ground">
      <div className="no-scrollbar pt-safe pb-safe flex w-full max-w-[480px] flex-col overflow-y-auto px-6">
        <span className="font-display pt-3 text-[17px] font-bold tracking-tight">VoixClaire</span>
        <div aria-hidden="true" className="relative mt-7 h-[124px] shrink-0">
          {TILES.map((tile) => (
            <span
              key={tile.voice}
              className="absolute top-2 flex h-[104px] w-[104px] items-center justify-center rounded-[26px]"
              style={{ left: tile.left, background: tile.color, transform: `rotate(${tile.rotate}deg)` }}
            >
              <Bars values={voiceBars(tile.voice)} height={62} barWidth={7} gap={6} />
            </span>
          ))}
        </div>
        <h1 className="font-display mt-7 text-[36px] font-bold leading-[1.08] tracking-[-0.025em]">
          Tes textes,
          <br />à voix haute.
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Une seule étape avant de commencer : relier l’app à ta clé Gemini.
        </p>
        <ol className="mt-6 flex flex-col gap-4">
          <li className="flex items-start gap-3.5">
            <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-raised text-[13px] font-bold">1</span>
            <span className="flex flex-col gap-0.5">
              <span className="text-[15px] font-semibold">Crée ta clé</span>
              <span className="text-[13px] leading-snug text-muted">
                Sur{' '}
                <a href={KEY_URL} target="_blank" rel="noreferrer" className="font-semibold text-accent underline underline-offset-2">
                  Google AI Studio
                </a>
                , bouton «&nbsp;Create API key&nbsp;».
              </span>
            </span>
          </li>
          <li className="flex items-start gap-3.5">
            <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-raised text-[13px] font-bold">2</span>
            <span className="flex flex-col gap-0.5">
              <span className="text-[15px] font-semibold">Colle-la ici</span>
              <span className="text-[13px] leading-snug text-muted">
                Elle reste sur cet appareil et n’est envoyée qu’à Google, pour générer tes audios.
              </span>
            </span>
          </li>
        </ol>
        <div className="mt-5">
          <KeyField value={value} onChange={setValue} onNotify={onNotify} />
        </div>
        {problem && (
          <div className="mt-3">
            <KeyProblem problem={problem} />
          </div>
        )}
        <div className="mt-auto flex flex-col items-center gap-1 pb-2 pt-6">
          <button
            type="button"
            disabled={!ready}
            onClick={() => void submit(value)}
            className={`font-display h-[58px] w-full rounded-full text-[17px] font-bold ${ready ? 'bg-accent text-ground' : 'bg-raised text-muted'}`}
          >
            {checking ? 'Vérification…' : 'Commencer'}
          </button>
          <button type="button" onClick={onSkip} className="h-11 px-4 text-[14px] font-semibold text-muted">
            Plus tard, visiter d’abord
          </button>
        </div>
      </div>
    </div>
  );
}

interface SettingsSheetProps {
  hasKey: boolean;
  currentKey: string;
  onSaveKey: (key: string) => void;
  onRemoveKey: () => void;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function SettingsSheet({ hasKey, currentKey, onSaveKey, onRemoveKey, onClose, onNotify }: SettingsSheetProps) {
  const [editing, setEditing] = useState(!hasKey);
  const [value, setValue] = useState('');
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
  const { checking, problem, submit } = useKeyCheck((key) => {
    onSaveKey(key);
    setEditing(false);
    setValue('');
  });
  const ready = value.trim().length >= 20 && !checking;

  return (
    <Sheet title="Réglages" onClose={onClose}>
      <p className="pb-1 pt-2 text-[13px] font-semibold text-muted">Clé Gemini</p>
      {editing ? (
        <div className="flex flex-col gap-3 py-2">
          <KeyField value={value} onChange={setValue} onNotify={onNotify} />
          {problem && <KeyProblem problem={problem} />}
          <p className="text-[13px] leading-snug text-muted">
            À créer sur{' '}
            <a href={KEY_URL} target="_blank" rel="noreferrer" className="font-semibold text-accent underline underline-offset-2">
              Google AI Studio
            </a>
            . Elle reste sur cet appareil.
          </p>
          <button
            type="button"
            disabled={!ready}
            onClick={() => void submit(value)}
            className={`h-12 rounded-full text-[15px] font-bold ${ready ? 'bg-accent text-ground' : 'bg-raised text-muted'}`}
          >
            {checking ? 'Vérification…' : 'Enregistrer la clé'}
          </button>
        </div>
      ) : (
        <>
          <SheetAction
            icon={<KeyRound className="h-[18px] w-[18px]" aria-hidden="true" />}
            label="Changer de clé"
            hint={`Clé actuelle : ${keyFingerprint(currentKey)}`}
            onClick={() => setEditing(true)}
          />
          <SheetAction
            icon={<Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />}
            label="Retirer la clé de cet appareil"
            danger
            onClick={() => {
              onRemoveKey();
              setEditing(true);
            }}
          />
        </>
      )}
      {!standalone && (
        <>
          <p className="pb-1 pt-4 text-[13px] font-semibold text-muted">Installer l’app</p>
          <div className="flex items-start gap-4 py-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised">
              <Smartphone className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            <p className="text-[14px] leading-relaxed text-soft">
              Sur iPhone, ouvre cette page dans Safari, touche Partager puis « Sur l’écran d’accueil ».
            </p>
          </div>
        </>
      )}
    </Sheet>
  );
}
