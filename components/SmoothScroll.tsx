"use client";

import { useEffect } from "react";
import { detectTier } from "@/lib/capability";
import { initScroll } from "@/lib/scroll";
import { siteStore } from "@/lib/store";

/** Resolves the device tier once, then boots Lenis + ScrollTrigger (or native scroll). */
export function SmoothScroll() {
  useEffect(() => {
    const tier = detectTier();
    siteStore.set({ tier });
    document.documentElement.dataset.tier = tier;
    return initScroll(tier !== "static");
  }, []);

  return null;
}
