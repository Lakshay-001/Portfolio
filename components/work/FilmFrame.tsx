"use client";

import { memo, useEffect, useRef, useState } from "react";
import { driveThumb } from "@/data/edits";
import type { Edit } from "@/data/types";
import { siteStore, useSite } from "@/lib/store";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * One edit as a frame of film. Shows the Drive still when there is one,
 * otherwise a typographic card. `armed` defers the image request until the section is near.
 */
export const FilmFrame = memo(function FilmFrame({
  edit,
  index,
  armed,
  mountVideo = true,
  live = false,
  onPlay,
  className = "",
  tabIndex,
}: {
  edit: Edit;
  index: number;
  armed: boolean;
  /** False keeps the still only: phones mount videos just for the frames around the active one. */
  mountVideo?: boolean;
  /**
   * When true the frame plays its video with sound if allowed: the whole edit (`full`) from
   * `start`, resuming where it paused, or the short `preview` loop when there is no full copy.
   */
  live?: boolean;
  onPlay: () => void;
  className?: string;
  tabIndex?: number;
}) {
  const [failed, setFailed] = useState(false);
  const src = driveThumb(edit);
  const portrait = edit.orientation === "portrait";
  const showImage = armed && src && !failed;
  const video = useRef<HTMLVideoElement>(null);
  // Whether this frame should be rolling right now (read by the pause handler).
  const wantRef = useRef(false);
  const [rolling, setRolling] = useState(false);
  const clip = edit.full ?? edit.preview;
  // Media fragment: the browser seeks to the highlight before the first frame is shown.
  const clipSrc = edit.full && edit.start ? `${edit.full}#t=${edit.start}` : clip;

  const sound = useSite((s) => s.sound);
  const lightboxOpen = useSite((s) => s.playing !== null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    wantRef.current = live && !lightboxOpen;
    if (!wantRef.current) {
      v.pause();
      return;
    }
    // Browsers only allow sound after the visitor has clicked or tapped the page;
    // if unmuted playback is refused, keep rolling muted and let the HUD offer sound.
    v.volume = 0.85;
    v.muted = !sound;
    v.play()
      .then(() => {
        if (sound) siteStore.set({ soundBlocked: false });
      })
      .catch(() => {
        if (v.muted) return;
        v.muted = true;
        siteStore.set({ soundBlocked: true });
        v.play().catch(() => {});
      });
  }, [live, lightboxOpen, sound]);

  return (
    <button
      type="button"
      onClick={onPlay}
      tabIndex={tabIndex}
      aria-label={`Watch ${edit.title}`}
      className={`group block text-left ${className}`}
    >
      <div className="film-frame">
        <div
          className={`relative overflow-hidden bg-[#2a2724] ${portrait ? "aspect-[9/16] h-[var(--reel-port)]" : "aspect-video w-[var(--reel-land)]"}`}
        >
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              decoding="async"
              onError={() => setFailed(true)}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex size-full flex-col justify-between bg-paper-2 p-[6%]">
              <span className="mono text-ink-dim">V1 · {pad(index + 1)}</span>
              <span className="display text-[clamp(2.2rem,5vw,4.5rem)] italic leading-[0.85]">
                {edit.title}
              </span>
            </div>
          )}
          {clipSrc && armed && mountVideo ? (
            <video
              ref={video}
              src={clipSrc}
              muted
              loop
              playsInline
              data-live={live ? "" : undefined}
              preload={live ? "auto" : "metadata"}
              onPlaying={() => setRolling(true)}
              onPause={(e) => {
                const v = e.currentTarget;
                // The browser sometimes pauses media on its own (power saving, focus);
                // the frame in front should keep rolling, so pick it back up.
                if (wantRef.current && !v.ended)
                  setTimeout(() => {
                    if (wantRef.current && v.paused) v.play().catch(() => setRolling(false));
                  }, 300);
                else setRolling(false);
              }}
              aria-hidden="true"
              className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${rolling ? "opacity-100" : "opacity-0"}`}
            />
          ) : null}
          {rolling ? (
            <span className="caps absolute left-3 top-3 flex items-center gap-1.5 bg-paper px-2 py-1 text-xs text-ink">
              <span className="rec-dot size-1.5 rounded-full bg-rec" /> Playing
            </span>
          ) : null}
          <span className="caps absolute right-3 top-3 bg-paper px-2 py-1 text-xs opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            Watch ↗
          </span>
        </div>
      </div>
      <p className="mono mt-3 flex justify-between gap-4 text-ink-dim">
        <span>
          {pad(index + 1)} · {edit.format}
        </span>
        <span>{edit.duration ?? edit.tags[0]}</span>
      </p>
    </button>
  );
});
