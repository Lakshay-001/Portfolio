import type { Tier } from "./store";

export const isTouch = () => window.matchMedia("(pointer: coarse)").matches;

/**
 * full   — desktop-class GPU: 3D timeline scene + smooth scroll
 * lite   — weaker / touch devices: smooth scroll, simplified scene (Phase 2+)
 * static — reduced motion or no WebGL: native scroll, 2D timeline only
 */
export function detectTier(): Tier {
  if (typeof window === "undefined") return "static";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "static";

  const canvas = document.createElement("canvas");
  const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
  if (!gl) return "static";
  gl.getExtension("WEBGL_lose_context")?.loseContext();

  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowMemory = (nav.deviceMemory ?? 8) < 4;
  const lowCpu = (navigator.hardwareConcurrency ?? 8) <= 4;

  // Any touch-first device, in any orientation: phones are wider than 768px in landscape.
  if (lowMemory || lowCpu || isTouch()) return "lite";
  return "full";
}
