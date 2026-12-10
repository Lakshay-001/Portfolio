"use client";

import { useEffect, useRef, useState } from "react";
import { FilmFrame } from "@/components/work/FilmFrame";
import { edits } from "@/data/edits";
import { bay, INTRO_VH } from "@/lib/bay";
import { scrollToTarget } from "@/lib/scroll";
import { siteStore, useSite } from "@/lib/store";
import { framesToTimecode, FPS } from "@/lib/timecode";

/*
  Scene 02 — the reel.
  A pinned stage: first the camera pushes into the laptop on the edit-bay desk (see EditBay),
  then it flies down a corridor of film: film stock runs along the floor and ceiling,
  every edit hangs as a frame. The section's length grows with the number of edits.
*/

const N = edits.length;
const P = 1000; // CSS perspective, px
const GAP = 1100; // z distance between frames, px
const SEG = 420; // length of one floor/ceiling film tile, px
const DEPTH = (N + 1.5) * GAP;
const TRAVEL = (N + 0.5) * GAP; // camera z at the end of the flight
const SEGMENTS = Math.ceil((DEPTH + GAP) / SEG);
const FOG_FAR = 5.2 * GAP;
const FOG_NEAR = 2.6 * GAP;

// Scroll budget (svh): first the push into the laptop screen, then the flight.
const FLIGHT_VH = (N + 0.5) * 62;
const INTRO = INTRO_VH / (INTRO_VH + FLIGHT_VH);

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const play = (slug: string) => siteStore.set({ playing: slug });
// Stable handlers, so memoised frames skip re-rendering as the active index changes.
const PLAY = edits.map((e) => () => play(e.slug));

// Phones: one looping strip of film per surface instead of ~30 separate GPU layers.
const STRIP_SEG = 440; // pattern period, px
const STRIP_LEN = 3080; // visible length, px
const STRIP_NEAR = 100; // z of the end nearest the viewer, px
const LIVE_DELAY = 160; // ms a frame must stay in front before its video starts

/** Section scroll progress at which frame i sits at the picture plane. */
const frameProgress = (i: number) =>
  INTRO + (1 - INTRO) * (((i + 1) * GAP) / TRAVEL);
const ease = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

/** The laptop screen rectangle at rest, in px, centred slightly above middle. */
function screenRect(w: number, h: number) {
  const sw = Math.min(w * (w < 768 ? 0.84 : 0.6), 960);
  const sh = Math.min(sw * 0.625, h * 0.56);
  return { x: (w - sw) / 2, y: h * 0.45 - sh / 2, w: sw, h: sh };
}

/** Opacity from distance to the viewer: fog far away, fade out just before passing the lens. */
function visibility(d: number, nearFade = 0.55) {
  const fog = clamp((FOG_FAR - d) / (FOG_FAR - FOG_NEAR));
  const pass = clamp((d - P * nearFade * 0.5) / (P * nearFade * 0.5));
  return fog * pass;
}

function Corridor({ lite }: { lite: boolean }) {
  const section = useRef<HTMLElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const playhead = useRef<HTMLDivElement>(null);
  const timecode = useRef<HTMLSpanElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [armed, setArmed] = useState(false);
  // Index of the frame whose preview clip is playing; -1 when the stage isn't on screen.
  const [live, setLive] = useState(-1);
  const sound = useSite((s) => s.sound);
  const soundBlocked = useSite((s) => s.soundBlocked);
  const soundOn = sound && !soundBlocked;

  const liveVideo = () =>
    section.current?.querySelector<HTMLVideoElement>("video[data-live]");

  // The first click / tap / key anywhere on the page is what browsers need before sound is allowed.
  useEffect(() => {
    const unlock = (event: Event) => {
      const { sound: wanted, soundBlocked: blocked } = siteStore.get();
      if (!wanted || !blocked) return;
      if ((event.target as Element | null)?.closest?.("[data-sound-toggle]"))
        return;
      const v = liveVideo();
      if (v) {
        v.muted = false;
        v.play().catch(() => {});
      }
      siteStore.set({ soundBlocked: false });
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    const v = liveVideo();
    if (v) {
      v.muted = !next;
      if (next) v.play().catch(() => {});
    }
    siteStore.set({ sound: next, soundBlocked: false });
  };

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let raf = 0;
    let running = false;
    let lastActive = -1;
    let lastLive = -2;
    let liveTimer = 0;
    // What was last drawn, so a frame where nothing moved costs one measurement.
    let drawn = "";

    // Static z of each moving element; the world translate is the camera.
    const nodes = Array.from(
      world.current?.querySelectorAll<HTMLElement>("[data-kind]") ?? [],
    );
    const zs = nodes.map((node) => Number(node.dataset.z ?? 0));
    const shown = nodes.map(() => "");
    const strips = Array.from(
      world.current?.parentElement?.querySelectorAll<HTMLElement>(
        ".film-strip-roll",
      ) ?? [],
    );

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const key = `${rect.top}|${rect.height}|${window.innerWidth}|${vh}|${bay.live}|${bay.present}`;
      if (key === drawn) return;
      drawn = key;
      const span = rect.height - vh;
      const raw = span > 0 ? clamp(-rect.top / span) : 0;
      const p = clamp((raw - INTRO) / (1 - INTRO));
      const cam = p * TRAVEL;

      // Push into the laptop. With the 3D room live, StudioRoom maps this screen onto the
      // laptop with a homography; otherwise fall back to a growing rounded clip.
      const e = ease(clamp(raw / INTRO));
      if (screen.current) {
        if (bay.present) {
          screen.current.style.clipPath = "none";
        } else {
          const vw = window.innerWidth;
          const r = screenRect(vw, vh);
          const top = r.y * (1 - e);
          const left = r.x * (1 - e);
          const bottom = (vh - r.y - r.h) * (1 - e);
          screen.current.style.clipPath = `inset(${top}px ${left}px ${bottom}px ${left}px round ${10 * (1 - e)}px)`;
        }
      }
      // With the 3D room, the HUD fades in just after the hand-off (the screen is
      // stretched to the laptop's shape until then); without it, near the end of the push-in.
      if (hud.current)
        hud.current.style.opacity = String(
          bay.present ? clamp((raw - INTRO) / 0.03) : clamp((e - 0.8) / 0.2),
        );

      if (world.current)
        world.current.style.transform = `translate3d(0,0,${cam.toFixed(1)}px)`;
      strips.forEach((roll) => {
        roll.style.transform = `translate3d(0,${(cam % STRIP_SEG).toFixed(1)}px,0)`;
      });
      nodes.forEach((node, i) => {
        const d = P - (zs[i] + cam);
        const kind = node.dataset.kind;
        const o =
          kind === "tile"
            ? // Film stock only reads mid-distance; up close it would swamp the HUD.
              visibility(d, 0.12) * clamp((d - P * 0.9) / (P * 0.8))
            : kind === "title"
              ? visibility(d, 0.9)
              : // The laptop shows the title card alone; frames fade in as it flies past.
                visibility(d, 0.8) * clamp((cam - 150) / 450);
        const next = o < 0.01 ? "0" : o.toFixed(3);
        if (next === shown[i]) return;
        shown[i] = next;
        // display:none (not just visibility) so hidden frames give their GPU memory back.
        node.style.display = next === "0" ? "none" : "";
        node.style.opacity = next;
        node.style.pointerEvents = o > 0.6 ? "auto" : "none";
      });

      if (playhead.current)
        playhead.current.style.transform = `translateX(${(p * 100).toFixed(2)}%)`;
      if (timecode.current)
        timecode.current.textContent = framesToTimecode(
          Math.round(p * N * 12 * FPS),
        );

      const next = Math.min(N - 1, Math.max(0, Math.round(cam / GAP - 1)));
      if (next !== lastActive) {
        lastActive = next;
        setActive(next);
      }

      // Play only while the stage is pinned and we're past the laptop push-in.
      const pinned = rect.top <= 1 && rect.bottom >= window.innerHeight - 1;
      const nextLive = pinned && cam > 300 ? next : -1;
      if (nextLive !== lastLive) {
        lastLive = nextLive;
        window.clearTimeout(liveTimer);
        // On phones a flick passes several frames; don't start a video decoder for each.
        if (lite && nextLive >= 0) {
          setLive(-1);
          liveTimer = window.setTimeout(() => setLive(nextLive), LIVE_DELAY);
        } else setLive(nextLive);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setArmed(true);
        if (entry.isIntersecting && !running) {
          running = true;
          raf = requestAnimationFrame(frame);
        } else if (!entry.isIntersecting && running) {
          running = false;
          cancelAnimationFrame(raf);
          lastLive = -1;
          drawn = "";
          window.clearTimeout(liveTimer);
          setLive(-1);
        }
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.clearTimeout(liveTimer);
    };
  }, [lite]);

  const jumpTo = (i: number) => {
    const el = section.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToTarget(
      top + frameProgress(i) * (el.offsetHeight - window.innerHeight),
    );
  };

  const tiles = lite
    ? []
    : Array.from({ length: SEGMENTS }, (_, k) => -k * SEG + SEG);
  const edit = edits[active];

  return (
    <section
      ref={section}
      id="reel"
      aria-label="The reel"
      style={{ height: `${100 + INTRO_VH + FLIGHT_VH}svh` }}
      className="relative z-10 overflow-x-clip"
    >
      <div className="reel-stage sticky top-0 h-[100svh]">
        <div
          ref={screen}
          data-bay-screen
          className="absolute inset-0 overflow-hidden bg-paper"
        >
          {/* Camera space: perspective lives here, below the clip-path (which would flatten 3D). */}
          <div
            className="absolute left-1/2 top-[var(--reel-mid)]"
            style={{ perspective: P, perspectiveOrigin: "0 0" }}
          >
            {lite
              ? ["40svh", "-40svh"].map((y) => (
                  <div
                    key={y}
                    aria-hidden="true"
                    className="film-strip"
                    style={{
                      height: STRIP_LEN,
                      transform: `translate3d(-50%, -50%, 0) translate3d(0, ${y}, ${STRIP_NEAR - STRIP_LEN / 2}px) rotateX(90deg)`,
                    }}
                  >
                    <div
                      className="film-strip-roll"
                      style={{ top: -STRIP_SEG }}
                    />
                    <div className="film-strip-fog" />
                  </div>
                ))
              : null}
            <div ref={world} className="reel-world">
              {tiles.map((z, k) => (
                <div
                  key={`f${k}`}
                  data-z={z}
                  data-kind="tile"
                  aria-hidden="true"
                  className="film-tile"
                  style={{
                    width: 420,
                    height: SEG - 6,
                    transform: `translate3d(-50%, -50%, 0) translate3d(0, 40svh, ${z}px) rotateX(90deg)`,
                  }}
                />
              ))}
              {tiles.map((z, k) => (
                <div
                  key={`c${k}`}
                  data-z={z}
                  data-kind="tile"
                  aria-hidden="true"
                  className="film-tile"
                  style={{
                    width: 420,
                    height: SEG - 6,
                    transform: `translate3d(-50%, -50%, 0) translate3d(0, -40svh, ${z}px) rotateX(90deg)`,
                  }}
                />
              ))}

              <div
                data-z={0}
                data-kind="title"
                className="w-max text-center"
                style={{ transform: "translate3d(-50%, -50%, 0)" }}
              >
                <p className="mono text-ink-dim">Scene 02 · {N} takes</p>
                <h2 className="display text-[clamp(5rem,19vw,19rem)]">
                  The reel
                </h2>
                <p className="caps mt-2 text-sm">Scroll to roll ↓</p>
              </div>

              {edits.map((e, i) => {
                const side = i % 2 === 0 ? -1 : 1;
                const z = -(i + 1) * GAP;
                return (
                  <div
                    key={e.slug}
                    data-z={z}
                    data-kind="frame"
                    style={{
                      transform: `translate3d(calc(var(--reel-x) * ${side}), 0px, ${z}px) rotateY(${side * -14}deg) translate(-50%, -50%)`,
                    }}
                  >
                    <FilmFrame
                      edit={e}
                      index={i}
                      armed={armed}
                      mountVideo={!lite || Math.abs(i - active) <= 1}
                      live={i === live}
                      onPlay={PLAY[i]}
                      tabIndex={-1}
                    />
                  </div>
                );
              })}

              <div
                data-z={-(N + 1.3) * GAP}
                data-kind="frame"
                className="w-max text-center"
                style={{
                  transform: `translate3d(-50%, -50%, ${-(N + 1.3) * GAP}px)`,
                }}
              >
                <p className="display text-[clamp(4rem,12vw,12rem)] italic">
                  That&apos;s a wrap
                </p>
                <p className="caps mt-2 text-sm">Full list below ↓</p>
              </div>
            </div>
          </div>

          {/* HUD — plain DOM over the corridor. Keyboard users reach every edit from here. */}
          <div ref={hud} className="pointer-events-none absolute inset-0 opacity-0">
            <div className="pointer-events-none absolute inset-x-4 top-16 flex items-start justify-between sm:inset-x-6 [@media(max-height:500px)]:top-4">
              <p className="caps flex items-center gap-2 text-sm">
                <span
                  className="rec-dot size-2 rounded-full bg-rec"
                  aria-hidden="true"
                />
                Scene 02 — The reel
              </p>
              <p className="mono text-ink-dim" aria-live="polite">
                {pad(active + 1)} / {pad(N)}
              </p>
            </div>

            <div className="pointer-events-auto absolute inset-x-0 bottom-0 bg-paper px-4 pb-5 pt-3 sm:px-6">
              <div className="mb-3 [@media(max-height:500px)]:mb-1 flex flex-col gap-3 sm:mb-4 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
                <div className="min-w-0">
                  <p className="mono text-ink-dim">
                    V1 · {pad(active + 1)} · {edit.format}
                  </p>
                  <p className="display truncate text-[clamp(2.4rem,6vw,5.5rem)] italic leading-[0.95] [@media(max-height:500px)]:text-[2rem]">
                    {edit.title}
                  </p>
                </div>
                <div className="flex shrink-0 items-center justify-between gap-5">
                  <button
                    type="button"
                    data-sound-toggle
                    onClick={toggleSound}
                    aria-pressed={soundOn}
                    aria-label={
                      soundOn ? "Mute previews" : "Turn preview sound on"
                    }
                    className={`mono flex items-center gap-2 py-2 text-[0.72rem] transition-colors hover:text-ink ${soundOn ? "text-ink" : "text-ink-dim"}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`eq flex h-3 items-end gap-[2px] ${soundOn ? "eq-on" : ""}`}
                    >
                      <span className="w-[3px] bg-current" />
                      <span className="w-[3px] bg-current" />
                      <span className="w-[3px] bg-current" />
                    </span>
                    {soundOn
                      ? "Sound on"
                      : soundBlocked && sound
                        ? "Tap for sound"
                        : "Sound off"}
                  </button>
                  <button
                    type="button"
                    onClick={() => play(edit.slug)}
                    className="caps shrink-0 border-b-2 border-ink pb-1 pt-2 text-sm transition-colors hover:border-rec hover:text-rec"
                  >
                    Watch ↗
                  </button>
                </div>
              </div>

              {/* The timeline: one clip per edit, a REC playhead tracking the scroll. */}
              <div className="relative">
                <ol className="flex h-9 gap-[3px]">
                  {edits.map((e, i) => (
                    <li key={e.slug} className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => jumpTo(i)}
                        aria-label={`Jump to ${e.title}`}
                        aria-current={i === active ? "true" : undefined}
                        className={`mono flex size-full items-center justify-center overflow-hidden px-1 text-left text-[0.7rem] sm:justify-start sm:px-2 ${
                          i === active
                            ? "bg-ink text-paper"
                            : "bg-paper-2 text-ink-dim hover:bg-line"
                        }`}
                      >
                        <span className="truncate">
                          {pad(i + 1)}
                          <span className="hidden sm:inline"> {e.title}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="pointer-events-none absolute inset-y-[-6px] left-0 right-0">
                  <div ref={playhead} className="h-full w-full">
                    <div className="h-full w-[2px] -translate-x-1/2 bg-rec" />
                  </div>
                </div>
              </div>
              <p className="mono mt-2 flex justify-between text-ink-faint [@media(max-height:500px)]:hidden">
                <span>V1 · Edits</span>
                <span ref={timecode}>00:00:00:00</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Reduced motion / no WebGL budget: the same frames as a flat, swipeable strip. */
function Strip() {
  return (
    <section
      id="reel"
      aria-label="The reel"
      className="reel-stage px-4 pt-24 sm:px-6"
    >
      <p className="caps flex items-center gap-2 text-sm">
        <span
          className="rec-dot size-2 rounded-full bg-rec"
          aria-hidden="true"
        />
        Scene 02 — The reel
      </p>
      <ol
        className="-mx-4 mt-8 flex snap-x snap-mandatory items-end gap-6 overflow-x-auto px-4 pb-6 sm:-mx-6 sm:px-6"
        data-lenis-prevent
      >
        {edits.map((e, i) => (
          <li
            key={e.slug}
            className="shrink-0 snap-start [--reel-land:min(70vw,560px)] [--reel-port:min(52svh,440px)]"
          >
            <FilmFrame edit={e} index={i} armed onPlay={() => play(e.slug)} />
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ReelSection() {
  const tier = useSite((s) => s.tier);
  return tier === "static" ? <Strip /> : <Corridor lite={tier === "lite"} />;
}
