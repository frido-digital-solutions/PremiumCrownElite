import { cn } from "@/lib/utils";

/**
 * Original artwork for a service card.
 *
 * Every panel is drawn from the service's own slug, so each card gets its own
 * composition while the set still reads as one family. Nothing is borrowed:
 * the geometry is generated, and the palette is the brand's own.
 */

function seedOf(value: string): number {
  let hash = 7;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 100000;
  }
  return hash;
}

function safeId(value: string): string {
  return value.replace(/[^a-zA-Z0-9-]/g, "");
}

export function ServiceArtwork({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  const seed = seedOf(slug);
  const variant = seed % 4;
  const gradientId = `lp-art-${safeId(slug)}`;
  const glowId = `lp-glow-${safeId(slug)}`;
  const bars = [0, 1, 2, 3, 4];

  return (
    <svg
      viewBox="0 0 480 300"
      className={cn("h-full w-full", className)}
      role="presentation"
      aria-hidden
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#132038" />
          <stop offset="55%" stopColor="#0b1220" />
          <stop offset="100%" stopColor="#070c17" />
        </linearGradient>
        <radialGradient id={glowId} cx="30%" cy="18%" r="70%">
          <stop offset="0%" stopColor="#c9a227" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#c9a227" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="480" height="300" fill={`url(#${gradientId})`} />
      <rect width="480" height="300" fill={`url(#${glowId})`} />

      {/* hairline grid */}
      <g stroke="#ffffff" strokeOpacity="0.05" strokeWidth="1">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((column) => (
          <line key={column} x1={column * 60} y1="0" x2={column * 60} y2="300" />
        ))}
        {[0, 1, 2, 3, 4].map((row) => (
          <line key={row} x1="0" y1={row * 60} x2="480" y2={row * 60} />
        ))}
      </g>

      {variant === 0 ? (
        // concentric arcs
        <g fill="none" strokeLinecap="round">
          {[54, 92, 130, 168].map((radius, index) => (
            <path
              key={radius}
              d={`M${60 - radius / 2} 300 A${radius} ${radius} 0 0 1 ${60 - radius / 2 + radius} ${300 - radius}`}
              stroke="#c9a227"
              strokeOpacity={0.5 - index * 0.1}
              strokeWidth={10 - index * 1.6}
            />
          ))}
        </g>
      ) : null}

      {variant === 1 ? (
        // ascending bars
        <g>
          {bars.map((bar) => {
            const height = 40 + bar * 32 + (seed % 17);
            return (
              <rect
                key={bar}
                x={72 + bar * 66}
                y={260 - height}
                width="26"
                height={height}
                rx="13"
                fill={bar === bars.length - 1 ? "#c9a227" : "#ffffff"}
                fillOpacity={bar === bars.length - 1 ? 0.95 : 0.14}
              />
            );
          })}
        </g>
      ) : null}

      {variant === 2 ? (
        // orbital rings
        <g transform="translate(250 150)" fill="none">
          <ellipse rx="150" ry="56" stroke="#c9a227" strokeOpacity="0.55" strokeWidth="2" />
          <ellipse
            rx="150"
            ry="56"
            transform="rotate(58)"
            stroke="#ffffff"
            strokeOpacity="0.22"
            strokeWidth="1.6"
          />
          <ellipse
            rx="104"
            ry="104"
            stroke="#ffffff"
            strokeOpacity="0.12"
            strokeWidth="1.4"
          />
          <circle r="8" fill="#c9a227" />
        </g>
      ) : null}

      {variant === 3 ? (
        // woven diagonals
        <g strokeLinecap="round">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((line) => (
            <line
              key={line}
              x1={-60 + line * 70}
              y1="300"
              x2={140 + line * 70}
              y2="0"
              stroke={line % 3 === 0 ? "#c9a227" : "#ffffff"}
              strokeOpacity={line % 3 === 0 ? 0.5 : 0.1}
              strokeWidth={line % 3 === 0 ? 3 : 1.5}
            />
          ))}
        </g>
      ) : null}
    </svg>
  );
}
