import type { DialogueSpeaker, DialogueTurn } from '../types/tts';
import { VOICES } from '../data/voices';

const TTS_MODEL = 'gemini-3.8-flash-tts';
export const MAX_CHARS = 5000;
const VOICE_NAMES = new Set(VOICES.map((v) => v.name));

export class TtsError extends Error {
  kind: 'key' | 'quota' | 'input' | 'network' | 'other';
  /** Message d'origine renvoyé par Google, pour comprendre un refus. */
  detail?: string;
  constructor(kind: TtsError['kind'], message: string, detail?: string) {
    super(message);
    this.kind = kind;
    this.detail = detail;
  }
}

function readGoogleError(err: unknown): { status: number; text: string } {
  const raw = err instanceof Error ? err.message : String(err);
  let status = typeof (err as { status?: unknown })?.status === 'number' ? (err as { status: number }).status : 0;
  let text = raw;
  const start = raw.indexOf('{');
  if (start >= 0) {
    try {
      const parsed = JSON.parse(raw.slice(start)) as { error?: { code?: number; message?: string; status?: string } };
      if (parsed.error) {
        status = status || parsed.error.code || 0;
        text = [parsed.error.status, parsed.error.message].filter(Boolean).join(' : ');
      }
    } catch {
      // message non structuré : on garde le texte brut
    }
  }
  return { status, text: text.replace(/\s+/g, ' ').trim().slice(0, 260) };
}

function toTtsError(err: unknown): TtsError {
  if (err instanceof TtsError) return err;
  const { status, text } = readGoogleError(err);
  const lower = text.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('load failed') || lower.includes('networkerror')) {
    return new TtsError('network', 'Pas de connexion. Ta bibliothèque reste disponible hors ligne.');
  }
  if (status === 401 || lower.includes('api key not valid') || lower.includes('api_key_invalid') || lower.includes('api key expired')) {
    return new TtsError('key', 'Google ne reconnaît pas cette clé. Recopie-la en entier depuis AI Studio.', text);
  }
  if (status === 403 || lower.includes('permission_denied')) {
    return new TtsError('key', 'Google refuse cette clé pour la synthèse vocale.', text);
  }
  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new TtsError('quota', 'Quota atteint, ou la synthèse vocale n’est pas incluse dans ton offre Gemini.', text);
  }
  if (status === 404 || lower.includes('not_found')) {
    return new TtsError('other', 'Le modèle vocal n’est pas accessible avec cette clé.', text);
  }
  if (status === 400 || lower.includes('invalid_argument')) {
    return new TtsError('input', 'Ce texte ou ces réglages n’ont pas été acceptés.', text);
  }
  return new TtsError('other', 'La voix n’a pas pu être générée. Réessaie dans un instant.', text);
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Le service renvoie soit un WAV complet, soit du PCM brut 24 kHz mono 16 bits. */
function toWavBlob(bytes: Uint8Array, mimeType?: string): Blob {
  const isRiff = bytes.length >= 4 && String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF';
  const mime = (mimeType ?? '').toLowerCase();
  const isPcm = !mime || mime.includes('pcm') || mime.includes('l16');
  if (isRiff || !isPcm) {
    return new Blob([bytes as BlobPart], { type: isRiff ? 'audio/wav' : mimeType || 'audio/wav' });
  }
  const rateMatch = /rate=(\d+)/.exec(mime);
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const header = new DataView(new ArrayBuffer(44));
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) header.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, 'RIFF');
  header.setUint32(4, 36 + bytes.length, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  ascii(36, 'data');
  header.setUint32(40, bytes.length, true);
  return new Blob([header.buffer, bytes as BlobPart], { type: 'audio/wav' });
}

type Part = { text: string; speechMetadata?: { style?: string; speaker?: string } };

async function callGemini(apiKey: string, parts: Part[], speechConfig: Record<string, unknown>): Promise<Blob> {
  if (!apiKey) throw new TtsError('key', 'Ajoute ta clé Gemini dans les réglages pour générer une voix.');
  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey, apiVersion: 'v1beta' });
    const response = await ai.models.generateContent({
      model: TTS_MODEL,
      contents: [{ role: 'user', parts }],
      config: { responseModalities: ['AUDIO'], speechConfig },
    });
    const inline = response.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!inline?.data) throw new TtsError('other', 'Aucun audio n’a été renvoyé. Réessaie dans un instant.');
    return toWavBlob(base64ToBytes(inline.data), inline.mimeType);
  } catch (err) {
    throw toTtsError(err);
  }
}

export function generateSolo(apiKey: string, text: string, voiceName: string, style: string): Promise<Blob> {
  const clean = text.trim();
  if (!clean) throw new TtsError('input', 'Écris d’abord un texte.');
  if (clean.length > MAX_CHARS) throw new TtsError('input', 'Le texte dépasse 5 000 caractères.');
  const voice = VOICE_NAMES.has(voiceName) ? voiceName : 'Kore';
  const part: Part = { text: clean };
  if (style.trim()) part.speechMetadata = { style: style.trim().slice(0, 240) };
  return callGemini(apiKey, [part], { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } });
}

export function generateDialogue(
  apiKey: string,
  rawSpeakers: [DialogueSpeaker, DialogueSpeaker],
  rawTurns: DialogueTurn[],
): Promise<Blob> {
  const speakers = rawSpeakers.map((sp, idx) => ({
    name: (sp.name.trim() || (idx === 0 ? 'Camille' : 'Thomas')).slice(0, 40),
    voiceName: VOICE_NAMES.has(sp.voiceName) ? sp.voiceName : idx === 0 ? 'Kore' : 'Puck',
    style: sp.style.trim().slice(0, 200),
  }));
  if (speakers[0].name.toLowerCase() === speakers[1].name.toLowerCase()) {
    speakers[1].name = `${speakers[1].name} 2`;
  }
  const turns = rawTurns.map((t) => ({ ...t, text: t.text.trim() })).filter((t) => t.text);
  if (turns.length === 0) throw new TtsError('input', 'Ajoute au moins une réplique.');
  if (turns.reduce((sum, t) => sum + t.text.length, 0) > MAX_CHARS) {
    throw new TtsError('input', 'Le dialogue dépasse 5 000 caractères.');
  }
  const parts: Part[] = turns.map((turn) => {
    const sp = speakers[turn.speakerIndex];
    const speechMetadata: Part['speechMetadata'] = { speaker: sp.name };
    if (sp.style) speechMetadata.style = sp.style;
    return { text: `${sp.name}: ${turn.text}`, speechMetadata };
  });
  return callGemini(apiKey, parts, {
    multiSpeakerVoiceConfig: {
      speakerVoiceConfigs: speakers.map((sp) => ({
        speaker: sp.name,
        voiceConfig: { prebuiltVoiceConfig: { voiceName: sp.voiceName } },
      })),
    },
  });
}

export function generatePreview(apiKey: string, voiceName: string): Promise<Blob> {
  const voice = VOICES.find((v) => v.name === voiceName);
  const line = voice?.sampleLine ?? `Bonjour, je suis la voix ${voiceName}.`;
  return generateSolo(apiKey, line, voiceName, 'Naturel, clair et chaleureux en français');
}

/** Demande à Google si la clé est reconnue, sans rien générer. */
export async function checkKey(apiKey: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', {
      headers: { 'x-goog-api-key': apiKey },
    });
  } catch {
    throw new TtsError('network', 'Pas de connexion pour vérifier la clé.');
  }
  if (response.ok) return;
  const body = await response.text().catch(() => '');
  throw toTtsError(Object.assign(new Error(body || `HTTP ${response.status}`), { status: response.status }));
}
