// Ballykeel Motor Factors logo: slanted orange "speed stripes" and a bold italic
// wordmark. compact: on phones show only the stripes, and on small screens drop the
// "Motor Factors" line, to leave room for the logged-in name.
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex cursor-default items-center gap-2" aria-label="Ballykeel Motor Factors" role="img">
      <SpeedStripes className="h-7 w-auto shrink-0" />
      <div className={`leading-none ${compact ? "hidden min-[420px]:block" : ""}`}>
        <p className="text-xl font-black tracking-tight text-navy-900 uppercase italic">Ballykeel</p>
        <p
          className={`mt-1 text-[10px] font-bold tracking-[0.28em] text-brand-600 uppercase ${compact ? "hidden sm:block" : ""}`}
        >
          Motor Factors
        </p>
      </div>
    </div>
  );
}

// Four slanted stripes, getting wider and darker towards the name.
// The browser tab icon (app/icon.svg) uses the same stripes.
function SpeedStripes({ className }: { className: string }) {
  const stripes = [
    { x: 0, width: 3, fill: "var(--color-brand-300)" },
    { x: 7, width: 4, fill: "var(--color-brand-400)" },
    { x: 15, width: 5, fill: "var(--color-brand-500)" },
    { x: 24, width: 7, fill: "var(--color-brand-600)" },
  ];
  return (
    <svg viewBox="0 0 40 28" className={className} aria-hidden="true">
      {stripes.map(({ x, width, fill }) => (
        <polygon key={x} points={`${x + 9},0 ${x + 9 + width},0 ${x + width},28 ${x},28`} fill={fill} />
      ))}
    </svg>
  );
}
