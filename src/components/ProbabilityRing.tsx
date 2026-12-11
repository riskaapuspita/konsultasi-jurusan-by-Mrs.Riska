import type {ChanceCategory} from '../types/consultation';

interface ProbabilityRingProps {
  value: number;
  category: ChanceCategory;
}

export function ProbabilityRing({value, category}: ProbabilityRingProps) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    category === 'Peluang Tinggi'
      ? '#7E22CE'
      : category === 'Peluang Kompetitif'
        ? '#DB2777'
        : category === 'Peluang Menengah'
          ? '#D97706'
          : '#BE123C';

  const trackColor = '#F3E8FF';

  return (
    <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
      <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth="5"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
        />
      </svg>
      <span className="absolute font-mono text-sm font-semibold text-slate-900 tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}
