/*
  The edit bay hand-off. One 3D room sits behind About and the start of the Reel;
  as the reel scrolls in, the camera flies into the laptop on the desk and the reel's
  DOM stage is mapped onto that laptop's screen. The two sides share these values.
*/

/** Scroll budget (svh) of the reel's pinned push-in before the corridor flight. */
export const INTRO_VH = 90;

export const bay = {
  /** True while the WebGL room is drawing and owns the reel screen's transform. */
  live: false,
  /** True while the room is mounted at all (it hands the screen back once the zoom completes). */
  present: false,
  /** Bumped when a texture finishes loading, so a room that draws on demand repaints. */
  paint: 0,
};

export function requestPaint() {
  bay.paint += 1;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 0 when the reel's top meets the viewport bottom → 1 at the end of its pinned push-in. */
export function dollyProgress(reelTop: number, vh: number) {
  return clamp((vh - reelTop) / (vh + (INTRO_VH / 100) * vh));
}
