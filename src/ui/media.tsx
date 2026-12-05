/**
 * Deterministische SVG-Medien (D-006): Cover, Avatare, Galerie — ohne externe
 * Assets. "missing"-Zustand wird explizit dargestellt.
 * Motion-Fluid Portfolio Layer (D-015): geschichtete Mineral-Kristalle & Hover-Zoom.
 */

function uidHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function ProjectCover({
  hue,
  label,
  variant = "standard",
  missing,
}: {
  hue: number;
  label: string;
  variant?: "standard" | "featured" | "compact" | "fullbleed";
  missing?: boolean;
}) {
  const h = ((hue % 360) + 360) % 360;
  const id = `cov-${h}-${variant}-${uidHash(label)}`;
  const heightCls = variant === "compact"
    ? "h-16"
    : variant === "featured"
      ? "h-48"
      : variant === "fullbleed"
        ? "absolute inset-0 h-full w-full"
        : "h-40";

  if (missing) {
    return (
      <div className={`flex items-center justify-center rounded-md border border-dashed border-border-strong bg-surface-raised text-fluid-2xs text-ink-muted ${heightCls}`}>
        Bildmaterial fehlt (Zustand)
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${variant === "fullbleed" ? "" : "rounded-md"} ${heightCls}`}>
      <svg
        viewBox="0 0 320 180"
        role="img"
        aria-label={label}
        className="fluid-media-zoom block size-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`hsl(${h} 34% 22%)`} />
            <stop offset="55%" stopColor={`hsl(${(h + 28) % 360} 36% 16%)`} />
            <stop offset="100%" stopColor={`hsl(${(h + 64) % 360} 40% 11%)`} />
          </linearGradient>
          <radialGradient id={`${id}-glow`} cx="52%" cy="46%" r="48%">
            <stop offset="0%" stopColor={`hsl(${(h + 170) % 360} 70% 62%)`} stopOpacity="0.45" />
            <stop offset="100%" stopColor={`hsl(${h} 40% 20%)`} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${id}-prism`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`hsl(${(h + 175) % 360} 62% 68%)`} />
            <stop offset="100%" stopColor={`hsl(${(h + 215) % 360} 50% 42%)`} />
          </linearGradient>
        </defs>

        <rect width="320" height="180" fill={`url(#${id}-bg)`} />
        <rect width="320" height="180" fill={`url(#${id}-glow)`} />

        {/* Subtile Blueprint-Linien */}
        <g stroke="white" strokeOpacity="0.06" strokeWidth="1">
          <line x1="0" y1="45" x2="320" y2="45" />
          <line x1="0" y1="90" x2="320" y2="90" />
          <line x1="0" y1="135" x2="320" y2="135" />
          <line x1="80" y1="0" x2="80" y2="180" />
          <line x1="160" y1="0" x2="160" y2="180" />
          <line x1="240" y1="0" x2="240" y2="180" />
        </g>

        {/* Äußerer Halo-Ring */}
        <circle cx="160" cy="90" r="64" fill="none" stroke={`hsl(${(h + 180) % 360} 65% 75%)`} strokeOpacity="0.16" strokeWidth="1" />
        <circle cx="160" cy="90" r="46" fill="none" stroke="white" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="4 4" />

        {/* Sekundäre Kristall-Flügel */}
        <polygon points="104,70 128,128 84,114" fill={`hsl(${h} 38% 58%)`} opacity="0.48" />
        <polygon points="216,70 192,128 236,114" fill={`hsl(${(h + 45) % 360} 42% 52%)`} opacity="0.38" />

        {/* Haupt-Bismut-Kristall */}
        <polygon
          points="160,24 214,68 192,132 128,132 106,68"
          fill={`url(#${id}-prism)`}
          opacity="0.92"
        />
        <polygon points="160,24 192,132 160,150" fill={`hsl(${(h + 200) % 360} 60% 72%)`} opacity="0.72" />
        <polygon points="160,24 128,132 160,150" fill={`hsl(${(h + 155) % 360} 48% 40%)`} opacity="0.68" />
        <polygon points="160,24 214,68 160,82" fill="white" opacity="0.18" />

        {/* Facetten-Kontur */}
        <polyline
          points="160,24 214,68 192,132 160,150 128,132 106,68 160,24"
          fill="none"
          stroke="white"
          strokeOpacity="0.28"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}

export function Avatar({ hue, name, size = 36 }: { hue: number; name: string; size?: number }) {
  const h = ((hue % 360) + 360) % 360;
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white/15 shadow-sm"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(135deg, hsl(${h} 52% 48%), hsl(${(h + 44) % 360} 54% 30%))`,
        fontSize: Math.max(10, size * 0.36),
      }}
    >
      {initials}
    </span>
  );
}

export function GalleryFrame({ hue, caption, missing, seed }: { hue: number; caption: string; missing?: boolean; seed: number }) {
  if (missing) {
    return (
      <figure className="rounded-lg border border-dashed border-border-strong bg-surface-raised p-pad-md text-center text-fluid-xs text-ink-muted">
        Medium fehlt — Zustand wird dargestellt.
        <figcaption className="mt-1">{caption}</figcaption>
      </figure>
    );
  }
  const h = (((hue + seed * 47) % 360) + 360) % 360;
  const gid = `gal-${h}-${seed}-${uidHash(caption)}`;
  return (
    <figure className="group overflow-hidden rounded-lg border border-border bg-surface shadow-[var(--shadow-card)]">
      <div className="overflow-hidden">
        <svg viewBox="0 0 320 180" role="img" aria-label={caption} className="fluid-media-zoom block h-44 w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={`hsl(${h} 30% 20%)`} />
              <stop offset="100%" stopColor={`hsl(${(h + 50) % 360} 34% 12%)`} />
            </linearGradient>
          </defs>
          <rect width="320" height="180" fill={`url(#${gid})`} />
          <circle cx={88 + seed * 24} cy={84} r={44} fill={`hsl(${(h + 65) % 360} 55% 58%)`} opacity="0.72" />
          <rect x={174} y={36} width={116} height={106} rx={12} fill={`hsl(${(h + 130) % 360} 38% 42%)`} opacity="0.82" />
          <path d={`M0 ${142 + seed * 4} Q 160 ${84 + seed * 8} 320 ${126 + seed * 4}`} stroke={`hsl(${(h + 205) % 360} 68% 74%)`} strokeWidth="2.5" fill="none" opacity="0.78" />
        </svg>
      </div>
      <figcaption className="px-3.5 py-2.5 text-fluid-2xs text-ink-secondary">{caption}</figcaption>
    </figure>
  );
}

/** Mini-Balkendiagramm (Analytics, illustrativ). */
export function BarChart({ series, label }: { series: number[]; label: string }) {
  const max = Math.max(...series, 1);
  return (
    <div role="img" aria-label={`${label}: ${series.join(", ")}`} className="flex h-32 items-end gap-1.5 rounded-lg border border-border bg-surface-raised/60 p-3">
      {series.map((v, i) => (
        <div
          key={i}
          className="flex-1 rounded-t-md bg-gradient-to-t from-accent/70 to-accent transition-all duration-300 hover:brightness-115"
          style={{ height: `${Math.max(6, (v / max) * 100)}%`, opacity: 0.55 + 0.45 * ((i + 1) / series.length) }}
        />
      ))}
    </div>
  );
}
