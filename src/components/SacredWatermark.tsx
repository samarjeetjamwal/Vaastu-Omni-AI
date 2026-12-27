export function SacredWatermark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 400"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      fill="none"
    >
      {/* Outer sacred geometry rings */}
      <circle cx="200" cy="200" r="192" stroke="currentColor" strokeWidth="0.75" />
      <circle cx="200" cy="200" r="168" stroke="currentColor" strokeWidth="0.6" />
      <circle cx="200" cy="200" r="126" stroke="currentColor" strokeWidth="0.6" />
      <circle cx="200" cy="200" r="78" stroke="currentColor" strokeWidth="0.6" />

      {/* Vastu Purusha cardinal & ordinal squares */}
      <rect x="64" y="64" width="272" height="272" stroke="currentColor" strokeWidth="0.75" />
      <rect
        x="64"
        y="64"
        width="272"
        height="272"
        stroke="currentColor"
        strokeWidth="0.6"
        transform="rotate(45 200 200)"
      />
      <rect x="112" y="112" width="176" height="176" stroke="currentColor" strokeWidth="0.6" />
      <rect
        x="112"
        y="112"
        width="176"
        height="176"
        stroke="currentColor"
        strokeWidth="0.5"
        transform="rotate(45 200 200)"
      />

      {/* 16-zone radial division lines */}
      {Array.from({ length: 16 }).map((_, i) => {
        const angle = (i * 22.5 * Math.PI) / 180;
        const x1 = 200 + Math.cos(angle) * 42;
        const y1 = 200 + Math.sin(angle) * 42;
        const x2 = 200 + Math.cos(angle) * 192;
        const y2 = 200 + Math.sin(angle) * 192;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth={i % 4 === 0 ? '0.8' : '0.45'}
          />
        );
      })}

      {/* Central Brahmasthan bindu */}
      <rect x="176" y="176" width="48" height="48" stroke="currentColor" strokeWidth="0.7" />
      <circle cx="200" cy="200" r="8" stroke="currentColor" strokeWidth="0.7" />
    </svg>
  );
}
