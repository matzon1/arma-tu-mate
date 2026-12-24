interface MeterProps {
  label: string;
  /** De 0 a 1. */
  value: number;
}

export function Meter({ label, value }: MeterProps) {
  return (
    <div className="flex flex-1 items-center gap-2.5">
      <span className="text-base">{label}</span>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        className="h-1.5 min-w-10 flex-1 overflow-hidden rounded-full bg-crema/20"
      >
        <div className="h-full origin-left bg-crema" style={{ transform: `scaleX(${value})` }} />
      </div>
    </div>
  );
}
