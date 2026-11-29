import { downloadWavBlob } from './audioUtils';

function slugify(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'enregistrement'
  );
}

/** Ouvre la feuille de partage iOS quand elle accepte les fichiers, sinon télécharge. */
export async function shareOrDownload(blob: Blob, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], `voixclaire-${slugify(title)}.wav`, { type: 'audio/wav' });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
    }
  }
  downloadWavBlob(blob, title);
  return 'downloaded';
}
