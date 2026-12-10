import { useSyncExternalStore } from "react";
import type { TrackId } from "@/data/types";

export type Solo = "all" | TrackId;
export type Tier = "full" | "lite" | "static";

type SiteState = {
  /** Which timeline track is soloed. Drives both DOM sections and (later) the 3D tracks. */
  solo: Solo;
  /** Rendering capability tier, resolved on the client after mount. */
  tier: Tier;
  /** True once the hero WebGL scene has drawn its first frame (hides the 2D fallback). */
  sceneReady: boolean;
  /** Slug of the edit open in the video lightbox, if any. */
  playing: string | null;
  /** Visitor wants sound on the reel previews. */
  sound: boolean;
  /** The browser refused unmuted autoplay (no click/tap on the page yet). */
  soundBlocked: boolean;
};

const initial: SiteState = {
  solo: "all",
  tier: "static",
  sceneReady: false,
  playing: null,
  sound: true,
  soundBlocked: false,
};
let state = initial;
const listeners = new Set<() => void>();

export const siteStore = {
  get: () => state,
  set(patch: Partial<SiteState>) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** Subscribe to a slice of site state. Selectors should return primitives. */
export function useSite<T>(selector: (s: SiteState) => T): T {
  return useSyncExternalStore(
    siteStore.subscribe,
    () => selector(state),
    () => selector(initial),
  );
}

/*
  Scroll progress is a high-frequency value (every frame while scrolling),
  so it lives outside React: consumers subscribe and write to the DOM / scene directly.
*/
let progress = 0;
const progressListeners = new Set<(p: number) => void>();

export const scrollProgress = {
  get: () => progress,
  set(next: number) {
    if (next === progress) return;
    progress = next;
    progressListeners.forEach((listener) => listener(next));
  },
  subscribe(listener: (p: number) => void) {
    progressListeners.add(listener);
    return () => {
      progressListeners.delete(listener);
    };
  },
};
