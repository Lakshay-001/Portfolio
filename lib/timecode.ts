export const FPS = 25;

/** Length of the "sequence" the page scroll is mapped onto, in seconds. */
export const SEQUENCE_SECONDS = 180;

const pad = (n: number) => String(n).padStart(2, "0");

export function framesToTimecode(frames: number, fps = FPS) {
  const total = Math.max(0, Math.floor(frames));
  const ff = total % fps;
  const seconds = Math.floor(total / fps);
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}:${pad(ff)}`;
}

export function secondsToTimecode(seconds: number, fps = FPS) {
  return framesToTimecode(Math.round(seconds * fps), fps);
}

export function progressToTimecode(progress: number, totalSeconds = SEQUENCE_SECONDS, fps = FPS) {
  return secondsToTimecode(Math.min(1, Math.max(0, progress)) * totalSeconds, fps);
}
