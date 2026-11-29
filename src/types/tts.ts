export type StudioMode = 'solo' | 'dialogue';
export type AppView = 'studio' | 'library' | 'voices';
export type VoiceGender = 'Féminine' | 'Masculine';
export type VoiceRegister = 'Narration' | 'Conversation' | 'Journalisme' | 'Pédagogie';

export interface VoiceOption {
  name: string;
  gender: VoiceGender;
  register: VoiceRegister;
  tone: string;
  description: string;
  sampleLine: string;
}

export interface StylePreset {
  id: string;
  label: string;
  prompt: string;
}

export interface DialogueSpeaker {
  name: string;
  voiceName: string;
  style: string;
}

export interface DialogueTurn {
  id: string;
  speakerIndex: 0 | 1;
  text: string;
}

export interface SoloScriptPayload {
  mode: 'solo';
  text: string;
  voiceName: string;
  style: string;
}

export interface DialogueScriptPayload {
  mode: 'dialogue';
  speakers: [DialogueSpeaker, DialogueSpeaker];
  turns: DialogueTurn[];
}

export type ScriptPayload = SoloScriptPayload | DialogueScriptPayload;

export interface SavedAudioItem {
  id: string;
  title: string;
  mode: StudioMode;
  textPreview: string;
  scriptPayload: ScriptPayload;
  voiceSummary: string;
  styleSummary: string;
  durationSec: number;
  sizeBytes: number;
  peaks: number[];
  audioBlob: Blob;
  createdAt: number;
}

export interface ActiveTrack {
  id: string;
  savedId: string | null;
  title: string;
  mode: StudioMode;
  textPreview: string;
  scriptPayload: ScriptPayload;
  voiceSummary: string;
  styleSummary: string;
  durationSec: number;
  sizeBytes: number;
  peaks: number[];
  audioBlob: Blob;
  objectUrl: string;
}

export interface ToastNotice {
  id: string;
  kind: 'success' | 'info' | 'error';
  message: string;
}
