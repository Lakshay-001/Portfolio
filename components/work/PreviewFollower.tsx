"use client";

import { useEffect, useRef, useState } from "react";

export type PreviewItem = {
  key: string;
  title: string;
  image?: string;
  video?: string;
  portrait?: boolean;
  label: string;
};

/**
 * Floating preview that trails the cursor over the work list (mouse only).
 * Images that fail to load (e.g. a Drive file without a thumbnail) fall back to a typographic card.
 */
export function PreviewFollower({
  items,
  activeKey,
  armed,
  scrubRatio,
}: {
  items: PreviewItem[];
  activeKey: string | null;
  armed: boolean;
  scrubRatio: React.RefObject<number>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const videos = useRef(new Map<string, HTMLVideoElement>());
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const pos = { ...target };
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      target.x = event.clientX;
      target.y = event.clientY;
    };
    const loop = () => {
      pos.x += (target.x - pos.x) * 0.18;
      pos.y += (target.y - pos.y) * 0.18;
      if (box.current)
        box.current.style.transform = `translate3d(${pos.x + 28}px, ${pos.y - 40}px, 0)`;
      const video = activeKey ? videos.current.get(activeKey) : undefined;
      if (video && Number.isFinite(video.duration))
        video.currentTime = scrubRatio.current * video.duration;
      frame = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    frame = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [activeKey, scrubRatio]);

  return (
    <div
      ref={box}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-40 hidden [@media(hover:hover)]:block"
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        const showImage = armed && item.image && !failed[item.key];
        return (
          <div
            key={item.key}
            className={`absolute left-0 top-0 overflow-hidden bg-ink shadow-[0_30px_60px_-20px_rgba(30,24,16,0.45)] transition-[opacity,transform] duration-300 ease-out ${
              item.portrait
                ? "w-[190px] aspect-[9/16]"
                : "w-[340px] aspect-video"
            } ${active ? "scale-100 opacity-100" : "scale-90 opacity-0"}`}
          >
            {showImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.image}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 size-full object-cover"
                onError={() => setFailed((f) => ({ ...f, [item.key]: true }))}
              />
            ) : (
              <span className="absolute inset-0 flex flex-col justify-between p-4 text-paper">
                <span className="mono text-paper/60">{item.label}</span>
                <span className="display text-[2.6rem] leading-[0.85]">
                  {item.title}
                </span>
              </span>
            )}
            {armed && item.video ? (
              <video
                ref={(el) => {
                  if (el) videos.current.set(item.key, el);
                  else videos.current.delete(item.key);
                }}
                src={item.video}
                muted
                playsInline
                preload={active ? "auto" : "none"}
                className="absolute inset-0 size-full object-cover"
              />
            ) : null}
            <span className="mono absolute bottom-2 left-2 bg-paper px-1.5 py-0.5 text-ink">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
