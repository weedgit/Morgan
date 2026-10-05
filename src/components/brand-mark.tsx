export function BrandMark({ name = "Teamp" }: { name?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand.png" alt="" className="brand-logo" width={72} height={72} />
      <span className="brand-name">{name}</span>
    </span>
  );
}

function Star({ x, y, r, className }: { x: number; y: number; r: number; className: string }) {
  const k = r * 0.22;
  return (
    <path
      className={className}
      d={`M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r}Z`}
    />
  );
}

export function BrandBarShapes() {
  return (
    <div className="brand-bar-shapes" aria-hidden>
      <svg viewBox="0 0 900 80" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <radialGradient id="bb-red" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#d0121a" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#d0121a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="bb-blue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2f6fc4" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#2f6fc4" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="170" cy="92" r="110" fill="url(#bb-red)" />
        <circle cx="430" cy="-20" r="120" fill="url(#bb-blue)" />
        <circle cx="690" cy="96" r="100" fill="url(#bb-red)" />

        <g fill="none" strokeWidth="1">
          <circle cx="300" cy="64" r="46" stroke="#2f6fc4" strokeOpacity="0.16" />
          <circle cx="560" cy="10" r="58" stroke="#d0121a" strokeOpacity="0.13" />
          <circle cx="780" cy="40" r="28" stroke="#475569" strokeOpacity="0.13" />
        </g>

        <path
          d="M0 58 C 150 30, 260 74, 420 46 S 690 22, 900 50"
          fill="none"
          stroke="#2f6fc4"
          strokeOpacity="0.16"
          strokeWidth="1.25"
        />
        <path
          d="M0 66 C 170 44, 300 82, 460 58 S 720 36, 900 62"
          fill="none"
          stroke="#d0121a"
          strokeOpacity="0.11"
          strokeWidth="1"
        />

        <Star x={238} y={26} r={7} className="fill-[#2f6fc4]/25" />
        <Star x={498} y={60} r={5} className="fill-[#d0121a]/25" />
        <Star x={640} y={22} r={9} className="fill-[#2f6fc4]/20" />
        <Star x={832} y={64} r={4} className="fill-[#475569]/25" />

        <g fill="#475569" fillOpacity="0.2">
          <circle cx="360" cy="20" r="1.6" />
          <circle cx="392" cy="68" r="1.2" />
          <circle cx="610" cy="54" r="1.4" />
          <circle cx="720" cy="16" r="1.2" />
        </g>
      </svg>
    </div>
  );
}

const DEFAULT_LINES: [string, string] = [
  "We turn ambitious ideas into reliable digital products,",
  "so grow, adapt, and move confidently into the future.",
];

export function BrandTagline({ lines = DEFAULT_LINES }: { lines?: [string, string] }) {
  return (
    <span className="brand-tagline hidden xl:block">
      {lines[0]}
      <br />
      {lines[1]}
    </span>
  );
}
