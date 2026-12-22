import { useId } from 'react';

/**
 * Decorative SVG graphics for the BattleIntro cinematic.
 * All artwork is original, inline, and driven by the C-ODE palette so it
 * scales cleanly from phones to projector displays without extra requests.
 */

export function FingerprintGlyph({ className }) {
  const ridges = [];
  for (let i = 0; i < 13; i += 1) {
    const t = i / 12;
    ridges.push({
      rx: 4 + t * 37,
      ry: 6 + t * 51,
      cx: 60 + Math.sin(t * 8.2) * 2.6,
      cy: 71 + t * 5,
      dash: i % 3 === 0 ? '58 7 22 6 44 9' : i % 3 === 1 ? '82 6 36 8' : '46 5 70 7 30 4',
      opacity: 0.86 - t * 0.32,
    });
  }
  return (
    <svg
      className={className}
      viewBox="0 0 120 150"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        {ridges.map((ridge, index) => (
          <ellipse
            key={index}
            cx={ridge.cx}
            cy={ridge.cy}
            rx={ridge.rx}
            ry={ridge.ry}
            strokeDasharray={ridge.dash}
            opacity={ridge.opacity}
            transform={`rotate(${-7 + index * 0.9} 60 71)`}
          />
        ))}
        <path d="M27 113c7 15 14 23 25 31" opacity="0.7" />
        <path d="M38 119c6 12 12 19 21 25" opacity="0.55" />
        <path d="M88 118c-5 14-12 23-22 30" opacity="0.7" />
        <path d="M78 122c-4 11-10 19-18 24" opacity="0.55" />
        <path d="M60 132c-2 8-6 13-10 17" opacity="0.65" />
        <path d="M61 133c2 7 5 12 9 16" opacity="0.5" />
      </g>
    </svg>
  );
}

function hashString(value) {
  let hash = 2166136261;
  const text = String(value ?? '');
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function Barcode({ value = 'C-ODE', className }) {
  const bars = [];
  let cursor = 0;
  let seed = hashString(value);
  while (cursor < 156) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const width = 1 + (seed % 3);
    const gap = 1 + ((seed >>> 4) % 2);
    const tall = (seed >>> 8) % 5 !== 0;
    bars.push({ x: cursor, width, tall });
    cursor += width + gap;
  }
  return (
    <svg
      className={className}
      viewBox="0 0 160 30"
      preserveAspectRatio="none"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {bars.map((bar, index) => (
        <rect
          key={index}
          x={bar.x}
          y={bar.tall ? 0 : 7}
          width={bar.width}
          height={bar.tall ? 30 : 23}
          opacity={bar.tall ? 0.92 : 0.55}
        />
      ))}
    </svg>
  );
}

const VS_DROPS = [
  [56, 286, 8, 15, -32], [52, 420, 5, 9, -18], [118, 246, 4, 4, 0],
  [148, 456, 6, 11, 22], [200, 470, 3, 3, 0], [232, 226, 4, 7, -48],
  [286, 188, 6, 12, -38], [330, 172, 3, 3, 0], [372, 128, 4, 4, 0],
  [398, 100, 7, 16, -42], [430, 86, 3, 3, 0], [456, 60, 5, 10, -36],
  [500, 70, 4, 4, 0], [544, 58, 8, 18, -28], [604, 46, 5, 12, -32],
  [656, 62, 6, 14, -20], [690, 46, 3, 3, 0], [716, 92, 4, 9, 18],
  [706, 154, 5, 10, 34], [744, 204, 3, 3, 0], [668, 232, 6, 12, 38],
  [622, 282, 4, 8, 28], [566, 330, 5, 11, 40], [504, 356, 3, 3, 0],
  [472, 404, 7, 13, 36], [416, 444, 4, 8, 28], [360, 470, 5, 9, 18],
  [302, 484, 3, 3, 0], [238, 452, 4, 7, 14], [196, 424, 3, 3, 0],
  [112, 478, 4, 8, 12], [74, 456, 3, 3, 0], [32, 390, 4, 9, -4],
  [86, 204, 3, 3, 0], [110, 168, 5, 10, -52], [146, 132, 3, 3, 0],
  [486, 132, 3, 3, 0], [536, 106, 4, 8, -24], [578, 296, 3, 3, 0],
  [396, 356, 3, 3, 0], [322, 394, 4, 7, 16], [268, 424, 3, 3, 0],
];

export function BloodSplash({ variant = 'vs', className }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (variant === 'vs') {
    return (
      <svg
        className={className}
        viewBox="0 0 780 520"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={`${uid}-core`} cx="52%" cy="52%" r="62%">
            <stop offset="0" stopColor="#c21c2a" />
            <stop offset="0.55" stopColor="#971321" />
            <stop offset="1" stopColor="#5a0811" />
          </radialGradient>
          <linearGradient id={`${uid}-edge`} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#6b0a13" stopOpacity="0.75" />
            <stop offset="0.5" stopColor="#b01725" stopOpacity="0.92" />
            <stop offset="1" stopColor="#7e0d18" stopOpacity="0.7" />
          </linearGradient>
        </defs>
        <g>
          <path
            d="M70 332c40-10 76-40 116-47 42-7 72 12 108 2 42-12 64-47 98-74 37-29 76-44 116-65 41-22 80-58 126-62-25 38-61 66-93 96-35 33-64 70-103 95-38 25-74 39-111 62-39 24-78 44-119 55-38 10-76 5-113 0-24-4-49-17-25-32 6-4 0-30 0-30Z"
            fill={`url(#${uid}-core)`}
            opacity="0.94"
          />
          <path
            d="M96 350c49-19 93-20 137-40 44-20 80-52 118-80 44-32 88-50 138-76 22-12 52-34 88-44-31 30-63 57-97 82-40 30-66 61-101 89-38 31-74 43-113 63-42 22-88 30-128 38-25 5-56 5-84-4 13-11 25-19 42-28Z"
            fill={`url(#${uid}-edge)`}
            opacity="0.62"
          />
          <ellipse cx="664" cy="200" rx="18" ry="9" fill="#8a101b" opacity="0.65" transform="rotate(-36 664 200)" />
          <ellipse cx="184" cy="394" rx="13" ry="6" fill="#8a101b" opacity="0.55" transform="rotate(-22 184 394)" />
          <g fill="#a31623">
            {VS_DROPS.map(([cx, cy, rx, ry, rotate], index) => (
              <ellipse
                key={index}
                cx={cx}
                cy={cy}
                rx={rx}
                ry={ry}
                opacity={0.45 + (index % 4) * 0.12}
                transform={`rotate(${rotate} ${cx} ${cy})`}
              />
            ))}
          </g>
        </g>
      </svg>
    );
  }

  if (variant === 'edge') {
    return (
      <svg
        className={className}
        viewBox="0 0 420 420"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={`${uid}-e`} cx="12%" cy="10%" r="82%">
            <stop offset="0" stopColor="#a81724" />
            <stop offset="0.6" stopColor="#6e0b15" />
            <stop offset="1" stopColor="#39060c" />
          </radialGradient>
        </defs>
        <path
          d="M0 0h214c-4 38-30 62-48 92-16 26-44 36-52 64-9 33 12 54-2 86-17 39-58 44-82 72-10 12-22 28-30 46V0Z"
          fill={`url(#${uid}-e)`}
          opacity="0.72"
        />
        <path
          d="M246 66c18 5 28 23 43 31 13 7 28 2 44 10 21 10 22 36 42 46 12 6 30 4 45 8v34c-27 2-54-11-82-8-30 3-58 21-85 4-25-16-27-51-43-75-10-15-25-28-27-44 14-9 42-14 63-6Z"
          fill="#7f0e18"
          opacity="0.6"
        />
        <g fill="#9d1421" opacity="0.55">
          <ellipse cx="88" cy="318" rx="12" ry="19" transform="rotate(28 88 318)" />
          <ellipse cx="34" cy="366" rx="8" ry="12" transform="rotate(35 34 366)" />
          <ellipse cx="142" cy="282" rx="6" ry="10" transform="rotate(24 142 282)" />
          <circle cx="178" cy="354" r="4" />
          <circle cx="216" cy="300" r="3" />
          <ellipse cx="286" cy="212" rx="7" ry="12" transform="rotate(-34 286 212)" />
          <circle cx="342" cy="256" r="4" />
          <circle cx="264" cy="160" r="3" />
        </g>
      </svg>
    );
  }

  // Corner stain used on dossiers (stain-a / stain-b).
  const flip = variant === 'stain-b';
  return (
    <svg
      className={className}
      viewBox="0 0 240 180"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        <radialGradient id={`${uid}-s`} cx="18%" cy="76%" r="84%">
          <stop offset="0" stopColor="#8f1220" />
          <stop offset="0.55" stopColor="#5f0a13" />
          <stop offset="1" stopColor="#2c0509" />
        </radialGradient>
      </defs>
      <path
        d="M8 172c20-24 14-47 35-62 18-13 40-6 54-21 13-15 11-38 29-49 22-14 43 11 61-1 10-7 13-24 27-25 13-1 12 21 6 36-8 19-28 25-31 47-3 19 11 36-2 52-15 19-43 9-66 15-25 6-49 18-77 12-15-3-24-15-36-4Z"
        fill={`url(#${uid}-s)`}
        opacity="0.82"
      />
      <g fill="#75101a" opacity="0.74">
        <ellipse cx="186" cy="132" rx="8" ry="13" transform="rotate(-28 186 132)" />
        <circle cx="212" cy="158" r="4" />
        <circle cx="160" cy="160" r="3" />
        <ellipse cx="128" cy="144" rx="4" ry="7" transform="rotate(18 128 144)" />
        <circle cx="216" cy="110" r="3" />
      </g>
    </svg>
  );
}

export function SlashMark({ className }) {
  return (
    <svg
      className={className}
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 66 64 8l-6 22-32 34-14 2Z" fill="currentColor" />
      <path d="m22 68 22-17 4 9-16 10-10-2Z" fill="currentColor" opacity="0.65" />
    </svg>
  );
}
