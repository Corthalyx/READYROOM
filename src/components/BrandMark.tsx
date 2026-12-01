interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="500" height="500" rx="110" fill="#12141D" />
        <rect
          x="70"
          y="70"
          width="360"
          height="360"
          rx="76"
          stroke="#363B4E"
          strokeWidth="26"
          fill="#161924"
        />
        <rect x="126" y="126" width="102" height="248" rx="30" fill="#9A89F8" />
        <rect x="262" y="126" width="112" height="110" rx="28" fill="#B8BCC8" />
        <rect x="262" y="264" width="112" height="110" rx="28" fill="#525663" />
      </svg>
      {!compact && (
        <span className="font-display text-[15px] font-bold tracking-[0.06em] text-[var(--text-primary)] whitespace-nowrap">
          READYROOM
        </span>
      )}
    </div>
  );
}
