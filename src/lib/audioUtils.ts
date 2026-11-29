export interface AudioMetadata {
  durationSec: number;
  peaks: number[];
}

const DEFAULT_PEAK_COUNT = 56;

export async function extractAudioMetadata(blob: Blob, peakCount = DEFAULT_PEAK_COUNT): Promise<AudioMetadata> {
  const arrayBuffer = await blob.arrayBuffer();

  // Compute WAV duration fallback from header if AudioContext fails
  const fallbackDuration = estimateWavDurationFromBytes(arrayBuffer);

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    try {
      const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
      const channelData = decoded.getChannelData(0);
      const blockSize = Math.max(1, Math.floor(channelData.length / peakCount));
      const rawPeaks: number[] = [];

      for (let i = 0; i < peakCount; i++) {
        const start = i * blockSize;
        const end = Math.min(channelData.length, start + blockSize);
        let peak = 0;
        for (let j = start; j < end; j++) {
          const val = Math.abs(channelData[j]);
          if (val > peak) peak = val;
        }
        rawPeaks.push(peak);
      }

      const maxPeak = Math.max(...rawPeaks, 0.01);
      const normalized = rawPeaks.map((p) => Math.max(0.12, Math.min(1, p / maxPeak)));

      return {
        durationSec: Number.isFinite(decoded.duration) ? decoded.duration : fallbackDuration,
        peaks: normalized,
      };
    } finally {
      await ctx.close();
    }
  } catch {
    return {
      durationSec: fallbackDuration,
      peaks: Array.from({ length: peakCount }, (_, idx) => 0.25 + ((idx * 17) % 55) / 100),
    };
  }
}

function estimateWavDurationFromBytes(buffer: ArrayBuffer): number {
  if (buffer.byteLength <= 44) return 0;
  const view = new DataView(buffer);
  const byteRate = view.getUint32(28, true);
  if (byteRate > 0) {
    return (buffer.byteLength - 44) / byteRate;
  }
  // 24kHz * 16-bit mono = 48000 bytes/sec
  return (buffer.byteLength - 44) / 48000;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

export function formatShortDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return '';
  }
}

export function estimateReadingSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  // Average French spoken cadence ~145 words/min
  return Math.max(1, Math.round((words / 145) * 60));
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function downloadWavBlob(blob: Blob, title: string): void {
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  const fileName = `voixclaire-${slug || 'enregistrement'}.wav`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
