import { voiceBars, voiceColor } from '../lib/voiceLook';

interface BarsProps {
  values: number[];
  height: number;
  barWidth?: number;
  gap?: number;
  color?: string;
  pulse?: boolean;
}

export function Bars({ values, height, barWidth = 4, gap = 3, color = '#0D0D0F', pulse = false }: BarsProps) {
  return (
    <span aria-hidden="true" className="flex items-center" style={{ gap, height }}>
      {values.map((value, index) => (
        <span
          key={index}
          className={pulse ? 'bar-pulse' : undefined}
          style={{
            width: barWidth,
            height: Math.max(barWidth, Math.round(height * value)),
            borderRadius: barWidth,
            background: color,
            animationDelay: pulse ? `${index * 0.12}s` : undefined,
          }}
        />
      ))}
    </span>
  );
}

interface CoverProps {
  voice: string;
  /** Deuxième voix : la pochette est alors coupée en deux couleurs. */
  secondVoice?: string;
  size: number;
  pulse?: boolean;
  className?: string;
}

/** Pochette carrée d'une voix : sa couleur et son motif de barres. */
export function Cover({ voice, secondVoice, size, pulse = false, className = '' }: CoverProps) {
  const first = voiceColor(voice);
  const second = secondVoice ? voiceColor(secondVoice) : null;
  const background =
    second && second !== first ? `linear-gradient(90deg, ${first} 50%, ${second} 50%)` : first;
  const barWidth = Math.max(3, Math.round(size / 14));
  return (
    <span
      className={`flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.25), background }}
    >
      <Bars
        values={voiceBars(voice)}
        height={Math.round(size * 0.62)}
        barWidth={barWidth}
        gap={Math.max(3, Math.round(barWidth * 0.8))}
        pulse={pulse}
      />
    </span>
  );
}
