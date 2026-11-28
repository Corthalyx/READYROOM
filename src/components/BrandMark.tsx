interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="24"
          height="24"
          rx="6"
          stroke="currentColor"
          strokeWidth="1.75"
          className="text-[var(--text-primary)] opacity-85"
        />
        <rect
          x="7"
          y="7"
          width="6"
          height="14"
          rx="1.5"
          fill="var(--accent)"
        />
        <rect
          x="15.5"
          y="7"
          width="5.5"
          height="6"
          rx="1.5"
          fill="currentColor"
          className="text-[var(--text-primary)] opacity-75"
        />
        <rect
          x="15.5"
          y="15"
          width="5.5"
          height="6"
          rx="1.5"
          fill="currentColor"
          className="text-[var(--text-primary)] opacity-30"
        />
      </svg>
      {!compact && (
        <span className="font-display text-[15px] font-bold tracking-[0.06em] text-[var(--text-primary)] whitespace-nowrap">
          READYROOM
        </span>
      )}
    </div>
  );
}
