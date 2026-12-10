import { TimecodeHUD } from "./TimecodeHUD";

/** Tiny fixed REC + scroll timecode, the one piece of "camera UI" kept on screen. */
export function RecIndicator() {
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-40 hidden sm:flex [@media(max-height:500px)]:hidden items-center gap-2 bg-paper/85 px-2 py-1">
      <span className="rec-dot size-1.5 rounded-full bg-rec" aria-hidden="true" />
      <span className="mono text-ink">Rec</span>
      <TimecodeHUD className="text-[0.6875rem] text-ink" />
    </div>
  );
}
