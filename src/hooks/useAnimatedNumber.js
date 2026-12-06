import { useEffect, useRef, useState } from 'react';

export default function useAnimatedNumber(target, duration = 700) {
  const [value, setValue] = useState(Number(target) || 0);
  const current = useRef(Number(target) || 0);

  useEffect(() => {
    const end = Number(target) || 0;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = end;
      setValue(end);
      return undefined;
    }

    const start = current.current;
    if (start === end) return undefined;

    const began = Date.now();
    let timer = 0;

    function tick() {
      const elapsed = Math.min(1, (Date.now() - began) / duration);
      const eased = 1 - (1 - elapsed) ** 3;
      setValue(start + (end - start) * eased);
      if (elapsed < 1) {
        timer = window.setTimeout(tick, 16);
      } else {
        current.current = end;
      }
    }

    timer = window.setTimeout(tick, 16);
    return () => {
      window.clearTimeout(timer);
      current.current = end;
    };
  }, [target, duration]);

  return value;
}
