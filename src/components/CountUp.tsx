import React, { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  value: number;
  format?: (n: number) => string;
  durationMs?: number;
  className?: string;
}

/** react-bits CountUp pattern, native: rAF tween with ease-out to the target. */
export const CountUp: React.FC<CountUpProps> = ({ value, format, durationMs = 800, className }) => {
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | null>(null);
  const displayRef = useRef(0);

  useEffect(() => {
    if (reduced || !Number.isFinite(value)) {
      displayRef.current = value;
      return;
    }
    // Tween from the CURRENT value, not zero: money figures update often
    // (every job change) and restarting at 0 made the line jump.
    const from = displayRef.current;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (value - from) * eased;
      displayRef.current = next;
      setDisplay(next);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, durationMs, reduced]);

  const shown = reduced || !Number.isFinite(value) ? value : display;
  const text = format ? format(shown) : shown.toLocaleString('es-ES', { maximumFractionDigits: 2 });
  return (
    <span className={className} aria-label={format ? format(value) : undefined}>
      {text}
    </span>
  );
};
