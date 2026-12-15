import { useEffect, useRef, useState } from 'react';

const canAnimate = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof requestAnimationFrame === 'function';

/** Counts up to `value` (a number or a formatted numeric string such as "1,204"). Static when reduced motion is preferred. */
export default function CountUp({ value, duration = 700 }) {
  const text = String(value ?? '');
  const target = Number(text.replace(/,/g, ''));
  const numeric = text !== '' && Number.isFinite(target);
  const [shown, setShown] = useState(text);
  const first = useRef(true);

  useEffect(() => {
    if (!numeric || !canAnimate() || !first.current) { setShown(text); first.current = false; return undefined; }
    first.current = false;
    let raf;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - p) ** 3;
      setShown(Math.round(target * eased).toLocaleString());
      if (p < 1) raf = requestAnimationFrame(step);
      else setShown(text);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  return <>{numeric && canAnimate() ? shown : text}</>;
}
