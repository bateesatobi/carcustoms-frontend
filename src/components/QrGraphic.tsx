import React from 'react';

/** Deterministic high-contrast SVG QR code graphic for Ed25519 BESC & Bon à Enlever passes */
export const QrGraphic: React.FC<{ seed: string; size?: number; valid?: boolean }> = ({
  seed,
  size = 112,
  valid = true,
}) => {
  const cells = 17;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) =>
    (r < 5 && c < 5) || (r < 5 && c >= cells - 5) || (r >= cells - 5 && c < 5);

  const rects: React.ReactNode[] = [];
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      let on = false;
      if (isFinder(r, c)) {
        const lr = r >= cells - 5 ? r - (cells - 5) : r;
        const lc = c >= cells - 5 ? c - (cells - 5) : c;
        on = lr === 0 || lr === 4 || lc === 0 || lc === 4 || (lr === 2 && lc === 2);
      } else {
        const bit = ((hash >>> ((r * 7 + c * 13) % 24)) ^ (r * 31 + c * 17)) & 1;
        on = bit === 1;
      }
      if (on) {
        rects.push(
          <rect
            key={`${r}-${c}`}
            x={c + 1}
            y={r + 1}
            width={1}
            height={1}
            fill={valid ? '#0B2545' : '#B31412'}
          />
        );
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cells + 2} ${cells + 2}`}
      className="bg-white rounded border border-[#CFD9E3] p-1 shrink-0"
      aria-label={`QR Ed25519 ${seed}`}
    >
      <rect width={cells + 2} height={cells + 2} fill="#FFFFFF" />
      {rects}
    </svg>
  );
};
