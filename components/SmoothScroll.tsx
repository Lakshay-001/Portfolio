"use client";

import { useEffect } from "react";
import { detectTier, isTouch } from "@/lib/capability";
import { initScroll } from "@/lib/scroll";
import { siteStore } from "@/lib/store";

/** Resolves the device tier once, then boots Lenis + ScrollTrigger (or native scroll). */
export function SmoothScroll() {
  useEffect(() => {
    const tier = detectTier();
    siteStore.set({ tier });
    document.documentElement.dataset.tier = tier;
    // Touch scrolling is already smooth, and runs off the main thread when left native.
    return initScroll(tier !== "static" && !isTouch());
  }, []);

  return null;
}
