/**
 * Deterministische SVG-Medien (D-006): Cover, Avatare, Galerie — ohne externe
 * Assets. "missing"-Zustand wird explizit dargestellt.
 */

export function ProjectCover({ hue, label, variant = "standard", missing }: { hue: number; label: string; variant?: "standard" | "featured" | "compact"; missing?: boolean }) {
  const h = hue % 360;
  const id = `cov-${h}-${variant}-${label.length}`;
  if (missing) {
    return (
      <div className={`flex items-center justify-center rounded-md border border-dashed border-border-strong bg-surface-raised text-fluid-2xs text-ink-muted ${variant === "compact" ? "h-16" : "h-36"}`}>
        Bildmaterial fehlt (Zustand)
      </div>
    );
  }
  return (
    <svg
      viewBox="0 0 160 90"
      role="img"
      aria-label={label}
      className={`w-full rounded-md ${variant === "compact" ? "h-16" : variant === "featured" ? "h-44" : "h-36"}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={`hsl(${h} 28% 30%)`} />
          <stop offset="100%" stopColor={`hsl(${(h + 40) % 360} 34% 18%)`} />
        </linearGradient>
      </defs>
      <rect width="160" height="90" fill={`url(#${id}-bg)`} />
      {/* Kristall-Facetten (Mineral-Motiv) */}
      <polygon points="80,12 108,34 96,66 64,66 52,34" fill={`hsl(${(h + 180) % 360} 42% 52%)`} opacity="0.9" />
      <polygon points="80,12 96,66 80,74" fill={`hsl(${(h + 200) % 360} 48% 62%)`} opacity="0.75" />
      <polygon points="80,12 64,66 80,74" fill={`hsl(${(h + 160) % 360} 40% 40%)`} opacity="0.7" />
      <polygon points="52,34 64,66 40,58" fill={`hsl(${h} 30% 55%)`} opacity="0.5" />
      <polygon points="108,34 96,66 124,58" fill={`hsl(${h} 30% 55%)`} opacity="0.35" />
      <rect width="160" height="90" fill="black" opacity="0.08" />
    </svg>
  );
}

export function Avatar({ hue, name, size = 36 }: { hue: number; name: string; size?: number }) {
  const h = hue % 360;
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: `linear-gradient(135deg, hsl(${h} 45% 45%), hsl(${(h + 40) % 360} 50% 32%))`, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

export function GalleryFrame({ hue, caption, missing, seed }: { hue: number; caption: string; missing?: boolean; seed: number }) {
  if (missing) {
    return (
      <figure className="rounded-md border border-dashed border-border-strong bg-surface-raised p-pad-md text-center text-fluid-xs text-ink-muted">
        Medium fehlt — Zustand wird dargestellt.
        <figcaption className="mt-1">{caption}</figcaption>
      </figure>
    );
  }
  const h = (hue + seed * 47) % 360;
  return (
    <figure className="overflow-hidden rounded-md border border-border">
      <svg viewBox="0 0 320 180" role="img" aria-label={caption} className="block h-40 w-full" preserveAspectRatio="xMidYMid slice">
        <rect width="320" height="180" fill={`hsl(${h} 25% 22%)`} />
        <circle cx={80 + seed * 30} cy={90} r={40} fill={`hsl(${(h + 60) % 360} 50% 55%)`} opacity="0.8" />
        <rect x={180} y={40} width={110} height={100} rx={8} fill={`hsl(${(h + 120) % 360} 35% 42%)`} opacity="0.85" />
        <path d={`M0 ${140 + seed * 4} Q 160 ${90 + seed * 8} 320 ${130 + seed * 4}`} stroke={`hsl(${(h + 200) % 360} 60% 70%)`} strokeWidth="3" fill="none" opacity="0.7" />
      </svg>
      <figcaption className="px-3 py-2 text-fluid-2xs text-ink-muted">{caption}</figcaption>
    </figure>
  );
}

/** Mini-Balkendiagramm (Analytics, illustrativ). */
export function BarChart({ series, label }: { series: number[]; label: string }) {
  const max = Math.max(...series, 1);
  return (
    <div role="img" aria-label={`${label}: ${series.join(", ")}`} className="flex h-28 items-end gap-1 rounded-md border border-border bg-surface p-2">
      {series.map((v, i) => (
        <div key={i} className="flex-1 rounded-t-sm bg-accent" style={{ height: `${Math.max(4, (v / max) * 100)}%`, opacity: 0.4 + 0.6 * (i / series.length) }} />
      ))}
    </div>
  );
}
