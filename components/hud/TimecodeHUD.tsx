"use client";

import { useEffect, useRef } from "react";
import { scrollProgress } from "@/lib/store";
import { progressToTimecode } from "@/lib/timecode";

/** Live HH:MM:SS:FF readout mapped to scroll position. Writes to the DOM directly, never re-renders. */
export function TimecodeHUD({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const render = (p: number) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (ref.current) ref.current.textContent = progressToTimecode(p);
      });
    };
    render(scrollProgress.get());
    const unsubscribe = scrollProgress.subscribe(render);
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <span ref={ref} aria-hidden="true" className={`font-mono tabular-nums ${className}`}>
      00:00:00:00
    </span>
  );
}
