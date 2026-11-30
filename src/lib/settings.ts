const KEY_STORAGE = 'voixclaire.geminiKey';

export function getApiKey(): string {
  try {
    return localStorage.getItem(KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setApiKey(value: string): void {
  try {
    if (value) localStorage.setItem(KEY_STORAGE, value);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    // stockage indisponible : la clé ne vivra que le temps de la session
  }
}

/** Un copier-coller embarque parfois des espaces, retours à la ligne ou guillemets. */
export function cleanKey(raw: string): string {
  return raw.replace(/[\s"'«»“”]/g, '');
}

/** Début et fin de la clé, pour la comparer à celle affichée dans AI Studio. */
export function keyFingerprint(key: string): string {
  if (key.length < 12) return `${key.length} caractères`;
  return `${key.slice(0, 4)}…${key.slice(-4)} · ${key.length} caractères`;
}
