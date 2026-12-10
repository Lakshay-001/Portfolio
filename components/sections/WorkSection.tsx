"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  type PreviewItem,
  PreviewFollower,
} from "@/components/work/PreviewFollower";
import { BuildComp, RenderQueue } from "@/components/work/BuildComp";
import { driveThumb, editCategories, edits } from "@/data/edits";
import { engineering } from "@/data/engineering";
import { refreshScroll } from "@/lib/scroll";
import { type Solo, siteStore, useSite } from "@/lib/store";

const pad = (n: number) => String(n).padStart(2, "0");
const shipped = engineering.filter((p) => p.status === "live");
const queued = engineering.filter((p) => p.status === "slot");
const slots = queued.length;

function readTrackParam(): Solo | null {
  const value = new URLSearchParams(window.location.search).get("track");
  return value === "v1" || value === "v2" ? value : null;
}

export function WorkSection() {
  const solo = useSite((s) => s.solo);
  const [category, setCategory] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const scrubRatio = useRef(0);

  // Restore ?track= and only start fetching preview media once the section is near.
  useEffect(() => {
    const track = readTrackParam();
    if (track) siteStore.set({ solo: track });
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Hover previews are mouse-only; don't fetch nine clips on a phone.
          if (window.matchMedia("(hover: hover)").matches) setArmed(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Pins are measured once; re-measure when the reel above swaps tiers or fonts land.
  const tier = useSite((s) => s.tier);
  useEffect(() => {
    const id = requestAnimationFrame(refreshScroll);
    void document.fonts.ready.then(() => requestAnimationFrame(refreshScroll));
    return () => cancelAnimationFrame(id);
  }, [tier]);

  const visibleEdits = useMemo(
    () => (category ? edits.filter((e) => e.tags.includes(category)) : edits),
    [category],
  );

  const previews: PreviewItem[] = useMemo(
    () => [
      ...edits.map((edit, i) => ({
        key: `v1-${edit.slug}`,
        title: edit.title,
        image: driveThumb(edit),
        video: edit.preview,
        portrait: edit.orientation === "portrait",
        label: `V1 · ${pad(i + 1)} · Watch`,
      })),
      ...shipped.map((p, i) => ({
        key: `v2-${p.slug}`,
        title: p.title,
        label: `V2 · ${pad(i + 1)} · ${p.type}`,
      })),
    ],
    [],
  );

  const setSolo = (next: Solo) => {
    siteStore.set({ solo: next });
    const url = new URL(window.location.href);
    if (next === "all") url.searchParams.delete("track");
    else url.searchParams.set("track", next);
    window.history.replaceState(null, "", url);
    requestAnimationFrame(refreshScroll);
  };

  const rowHandlers = (key: string) => ({
    onPointerEnter: (event: React.PointerEvent) => {
      if (event.pointerType === "mouse") setHovered(key);
    },
    onPointerLeave: () => setHovered((h) => (h === key ? null : h)),
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      scrubRatio.current = Math.min(
        1,
        Math.max(0, (event.clientX - rect.left) / rect.width),
      );
    },
  });

  return (
    <section ref={sectionRef} id="work" className="relative scroll-mt-4">
      <div className="px-4 pb-16 pt-36 sm:px-10 sm:pb-24 sm:pt-56 lg:px-16">
        <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          <h2 className="display text-[clamp(4rem,13vw,13rem)]">
            Selected work
          </h2>
          <div className="flex flex-col items-start gap-3 pb-2 sm:items-end">
            <p className="caps text-sm">
              {edits.length} edits · {shipped.length}{" "}
              {shipped.length === 1 ? "build" : "builds"}
            </p>
            <div className="flex gap-4" role="group" aria-label="Filter work">
              {(
                [
                  ["all", "All"],
                  ["v1", "Edits"],
                  ["v2", "Builds"],
                ] as [Solo, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={solo === id}
                  onClick={() => setSolo(id)}
                  className={`caps text-sm underline-offset-[6px] transition-opacity ${
                    solo === id
                      ? "underline decoration-2"
                      : "opacity-40 hover:opacity-100"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </header>
      </div>

      {/* Builds: one pinned, scroll-scrubbed motion comp each. Edits are showcased in the reel above. */}
      <div hidden={solo === "v1"}>
        {shipped.map((project, i) => (
          <BuildComp key={project.slug} project={project} index={i} />
        ))}
        <RenderQueue projects={queued} offset={shipped.length} />
      </div>

      {/* Index: everything at a glance, filterable, with the cursor preview. */}
      <div className="px-4 pb-32 pt-24 sm:px-10 sm:pb-44 sm:pt-36 lg:px-16">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h3 className="display text-[clamp(2.75rem,7vw,7rem)]">Index</h3>
          <p className="mono text-ink-dim">Every cut and build at a glance</p>
        </div>

        {/* V1 — edits */}
        <div
          hidden={solo === "v2"}
          id="v1"
          className="mt-10 scroll-mt-4 sm:mt-14"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b-2 border-ink pb-4">
            <p className="caps text-sm">V1 — Video edits</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {[null, ...editCategories].map((c) => (
                <button
                  key={c ?? "all"}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={`mono transition-opacity ${category === c ? "text-ink" : "text-ink-faint hover:text-ink"}`}
                >
                  {c ?? "All"}
                </button>
              ))}
            </div>
          </div>

          <ul className="work-list">
            {visibleEdits.map((edit) => {
              const n = edits.indexOf(edit) + 1;
              const key = `v1-${edit.slug}`;
              return (
                <li
                  key={edit.slug}
                  className="work-row border-b border-line transition-colors duration-200"
                >
                  <button
                    type="button"
                    onClick={() => siteStore.set({ playing: edit.slug })}
                    {...rowHandlers(key)}
                    className="grid w-full grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-x-6 py-5 text-left sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,15rem)_7rem] sm:py-7"
                  >
                    <span className="mono">{pad(n)}</span>
                    <span className="display text-[clamp(1.9rem,3.6vw,3.5rem)] italic leading-[0.9]">
                      {edit.title}
                    </span>
                    <span className="caps hidden text-[0.8rem] sm:block">
                      {edit.format}
                      <span className="mono mt-1 block normal-case">
                        {edit.tags.join(" / ")}
                      </span>
                    </span>
                    <span className="caps text-right text-sm">Watch ↗</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* V2 — builds */}
        <div
          hidden={solo === "v1"}
          id="v2"
          className="mt-20 scroll-mt-4 sm:mt-28"
        >
          <div className="flex items-baseline justify-between gap-4 border-b-2 border-ink pb-4">
            <p className="caps text-sm">V2 — Full-stack builds</p>
            {slots ? (
              <p className="mono text-ink-faint">{slots} in progress</p>
            ) : null}
          </div>

          <ul className="work-list">
            {engineering.map((project, i) => {
              const key = `v2-${project.slug}`;
              if (project.status === "slot") {
                return (
                  <li
                    key={project.slug}
                    className="border-b border-dashed border-line py-5 text-ink-faint sm:py-7"
                  >
                    <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-x-6 sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,15rem)_7rem]">
                      <span className="mono">{pad(i + 1)}</span>
                      <span className="display text-[clamp(1.9rem,3.6vw,3.5rem)] italic leading-[0.9]">
                        {project.title}
                      </span>
                      <span className="caps hidden text-[0.8rem] sm:block">
                        {project.type}
                      </span>
                      <span className="caps text-right text-sm">Soon</span>
                    </div>
                  </li>
                );
              }
              const href = project.links?.live ?? project.links?.repo;
              return (
                <li
                  key={project.slug}
                  className="work-row border-b border-line transition-colors duration-200"
                >
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    {...rowHandlers(key)}
                    className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-x-6 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_minmax(0,15rem)_7rem] sm:py-7"
                  >
                    <span className="mono">{pad(i + 1)}</span>
                    <span className="display text-[clamp(1.9rem,3.6vw,3.5rem)] italic leading-[0.9]">
                      {project.title}
                    </span>
                    <span className="caps hidden text-[0.8rem] sm:block">
                      {project.type}
                      <span className="mono mt-1 block normal-case">
                        {project.stack.join(" / ")}
                      </span>
                    </span>
                    <span className="caps text-right text-sm">
                      {project.links?.live ? "Live ↗" : "Source ↗"}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <PreviewFollower
        items={previews}
        activeKey={hovered}
        armed={armed}
        scrubRatio={scrubRatio}
      />
    </section>
  );
}
