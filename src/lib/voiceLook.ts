import { VOICES } from '../data/voices';

const PALETTE = ['#FF6B4A', '#FFC533', '#8B6CFF', '#39C6F4', '#FF7AB8', '#35D39A'];

function hash(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** Couleur de pochette stable pour chaque voix. */
export function voiceColor(voiceName: string): string {
  const index = VOICES.findIndex((v) => v.name === voiceName);
  return PALETTE[(index >= 0 ? index : hash(voiceName)) % PALETTE.length];
}

/** Motif de barres propre à chaque voix, valeurs entre 0,3 et 1. */
export function voiceBars(voiceName: string, count = 5): number[] {
  let h = hash(voiceName);
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    h = (h * 1103515245 + 12345) >>> 0;
    out.push(0.3 + ((h >>> 8) % 71) / 100);
  }
  return out;
}
