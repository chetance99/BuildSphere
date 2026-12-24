import { useEffect, useRef, useState } from "react";

/**
 * Measures the available chart width. Charts use a minimum logical width so
 * labels stay readable on phones; the wrapper scrolls horizontally when the
 * viewport is narrower than that minimum.
 */
export function useChartWidth(minWidth: number) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(minWidth);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const available = Math.floor(element.clientWidth);
      const next = Math.max(minWidth, available);
      setWidth((previous) => (previous === next ? previous : next));
    };

    update();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(update);
      observer.observe(element);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [minWidth]);

  return { ref, width };
}
