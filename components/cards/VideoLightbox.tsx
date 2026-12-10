"use client";

import { useEffect, useRef } from "react";

/** Native <dialog> player. Plays the local full-length MP4 when there is one, else the Drive embed. Media only mounts while open. */
export function VideoLightbox({
  open,
  onClose,
  title,
  src,
  video,
  poster,
  portrait = false,
  meta,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Drive embed URL, used when there is no local video. */
  src: string;
  video?: string;
  poster?: string;
  portrait?: boolean;
  meta: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      data-lenis-prevent
      aria-label={title}
      className={`m-auto max-w-none bg-paper p-0 text-ink backdrop:bg-ink/85 ${portrait ? "w-[min(calc(76svh*9/16),calc(100%-2rem))]" : "w-[min(1180px,calc(100%-2rem))]"}`}
    >
      <div className="flex items-end justify-between gap-4 px-4 pb-3 pt-4">
        <div className="min-w-0">
          <p className="mono text-ink-dim">{meta}</p>
          <p className="display truncate text-[clamp(2rem,4vw,3.5rem)] italic">
            {title}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="caps shrink-0 text-sm hover:opacity-50"
        >
          Close ✕
        </button>
      </div>
      <div className={`bg-ink ${portrait ? "aspect-[9/16]" : "aspect-video"}`}>
        {open && video ? (
          // The click that opened the player counts as a gesture, so this starts with sound.
          <video
            key={video}
            src={video}
            poster={poster}
            controls
            autoPlay
            playsInline
            className="size-full bg-ink object-contain"
          />
        ) : open && src ? (
          <iframe
            src={src}
            title={title}
            allow="autoplay; fullscreen"
            allowFullScreen
            className="size-full"
          />
        ) : null}
      </div>
    </dialog>
  );
}
