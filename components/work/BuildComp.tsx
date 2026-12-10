"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import type { EngineeringProject } from "@/data/types";
import { useSite } from "@/lib/store";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const pad = (n: number) => String(n).padStart(2, "0");
const DEPTH = 16; // extrusion layers

/** Real 3D extruded type: stacked copies receding in z, front face lit, sides shaded. */
function Extruded({
  text,
  layers = DEPTH,
  className = "",
}: {
  text: string;
  layers?: number;
  className?: string;
}) {
  return (
    <span
      className={`relative inline-block ${className}`}
      style={{ transformStyle: "preserve-3d" }}
    >
      {Array.from({ length: layers }, (_, i) => {
        const depth = layers - 1 - i; // back to front
        const t = depth / (layers - 1);
        const c = Math.round(96 - t * 66);
        return (
          <span
            key={i}
            aria-hidden="true"
            className={
              depth === 0 ? "relative block" : "absolute inset-0 block"
            }
            style={{
              transform: `translateZ(${(-depth * 3 * (DEPTH - 1)) / (layers - 1)}px)`,
              color:
                depth === 0 ? "#f1eee8" : `rgb(${c + 8}, ${c + 2}, ${c - 6})`,
            }}
          >
            {text}
          </span>
        );
      })}
    </span>
  );
}

/*
  A build = a dark 3D comp: extruded title tumbling in on a moving grid floor,
  the stack orbiting it as a ring of tags, summary typing on as a lower third.
*/
export function BuildComp({
  project,
  index,
}: {
  project: EngineeringProject;
  index: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const tier = useSite((s) => s.tier);
  const animate = tier !== "static";
  const lite = tier === "lite";
  const href = project.links?.live ?? project.links?.repo;
  const ring = project.stack.length ? project.stack : ["Building"];
  const words = project.title.split(" ");

  useGSAP(
    () => {
      if (!animate) return;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: lite ? root.current?.parentElement : root.current,
          start: lite ? "top 60%" : "top top",
          end: lite ? "bottom bottom" : "+=120%",
          scrub: 0.8,
          // Phones pin with CSS sticky (below): a JS pin trails native touch scrolling.
          pin: !lite,
          anticipatePin: lite ? 0 : 1,
        },
      });
      // Scrolling a masked background repaints it every frame; too much for a phone.
      if (!lite)
        tl.fromTo(
          ".b-floor",
          { backgroundPositionY: "0px" },
          { backgroundPositionY: "960px", duration: 10 },
          0,
        );
      tl.fromTo(
        ".b-floor-wrap",
        { opacity: 0, rotateX: 88 },
        { opacity: 1, rotateX: 74, duration: 2, ease: "power2.out" },
        0,
      );
      tl.fromTo(
        ".b-word",
        { rotateY: -75, rotateX: 35, z: -900, opacity: 0 },
        {
          rotateY: 0,
          rotateX: 0,
          z: 0,
          opacity: 1,
          duration: 2.6,
          stagger: 0.5,
          ease: "expo.out",
        },
        0.4,
      );
      tl.fromTo(
        ".b-title",
        { rotateY: -26, rotateX: 14 },
        { rotateY: 22, rotateX: -8, duration: 10 },
        0,
      );
      // Stack tags orbit the title as camera-facing billboards on a tilted ellipse.
      const tags = gsap.utils.toArray<HTMLElement>(".b-tag", root.current);
      const orbit = { a: 0 };
      const place = () => {
        const narrow = window.innerWidth < 768;
        const r = Math.min(window.innerWidth * (narrow ? 0.27 : 0.36), 460);
        const tilt = narrow ? 1.9 : 0.28;
        tags.forEach((tag, i) => {
          const a = orbit.a + (i / tags.length) * Math.PI * 2;
          const z = Math.sin(a) * r;
          gsap.set(tag, {
            x: Math.cos(a) * r,
            y: Math.sin(a) * r * tilt,
            z,
            xPercent: -50,
            yPercent: -50,
            opacity: 0.35 + 0.65 * ((z / r + 1) / 2),
          });
        });
      };
      place();
      tl.to(orbit, { a: Math.PI * 1.6, duration: 10, onUpdate: place }, 0);
      tl.fromTo(
        ".b-ring-wrap",
        { scale: 0.2, opacity: 0 },
        { scale: 1, opacity: 1, duration: 2.2, ease: "back.out(1.6)" },
        1.6,
      );
      tl.fromTo(
        ".b-line",
        { scaleX: 0 },
        { scaleX: 1, duration: 1.2, stagger: 0.15, ease: "expo.out" },
        2.6,
      );
      tl.fromTo(
        ".b-copy",
        { yPercent: 110 },
        { yPercent: 0, duration: 1, stagger: 0.12, ease: "expo.out" },
        2.9,
      );
      // Out: everything tips forward off the floor.
      tl.to(
        ".b-title",
        {
          z: 600,
          opacity: 0,
          ...(lite ? {} : { filter: "blur(10px)" }),
          duration: 2,
          ease: "power3.in",
        },
        8,
      );
      tl.to(
        ".b-ring-wrap",
        { scale: 2.4, opacity: 0, duration: 2, ease: "power3.in" },
        8,
      );
      tl.to(".b-hud", { opacity: 0, duration: 1 }, 8.4);
    },
    { scope: root, dependencies: [animate, lite], revertOnUpdate: true },
  );

  return (
    <div className={lite ? "relative h-[220svh] bg-ink" : undefined}>
    <div
      ref={root}
      className={`h-[100svh] overflow-hidden bg-ink text-paper ${lite ? "sticky top-0" : "relative"}`}
      style={{ perspective: 1100 }}
    >
      {/* Grid floor */}
      <div
        aria-hidden="true"
        className="b-floor-wrap absolute inset-x-[-50%] bottom-[-30%] h-[90%] origin-bottom"
        style={{ transform: "rotateX(74deg)" }}
      >
        <div
          className="b-floor size-full"
          style={{
            backgroundImage:
              "linear-gradient(rgba(241,238,232,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(241,238,232,0.18) 1px, transparent 1px)",
            backgroundSize: "80px 80px",
            maskImage: "linear-gradient(to top, black 30%, transparent 95%)",
          }}
        />
      </div>

      {/* Title + orbiting stack, centred in 3D */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ transformStyle: "preserve-3d" }}
      >
        <div
          className="b-title relative"
          style={{ transformStyle: "preserve-3d" }}
        >
          <h3
            aria-label={project.title}
            className="display text-center text-[clamp(3.5rem,11vw,12rem)] leading-[0.82]"
            style={{ transformStyle: "preserve-3d" }}
          >
            {words.map((w, i) => (
              <span
                key={i}
                className="b-word block"
                style={{ transformStyle: "preserve-3d" }}
              >
                <Extruded text={w} layers={lite ? 5 : DEPTH} />
              </span>
            ))}
          </h3>

          {animate ? (
            <div
              aria-hidden="true"
              className="b-ring-wrap pointer-events-none absolute left-1/2 top-1/2"
              style={{ transformStyle: "preserve-3d" }}
            >
              {ring.map((tag) => (
                <span
                  key={tag}
                  className="b-tag mono absolute left-0 top-0 whitespace-nowrap border border-paper/40 bg-ink px-2 py-1 text-paper"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : (
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {ring.map((tag) => (
                <span
                  key={tag}
                  className="mono border border-paper/40 px-2 py-1"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* HUD */}
      <div className="b-hud absolute inset-x-4 top-16 flex justify-between sm:inset-x-6">
        <p className="caps flex items-center gap-2 text-sm">
          <span className="size-2 rounded-full bg-ochre" aria-hidden="true" />
          V2 · {pad(index + 1)} · {project.type}
        </p>
        <p className="mono text-paper/50">Build</p>
      </div>
      <div className="b-hud absolute inset-x-4 bottom-8 flex flex-wrap items-end justify-between gap-6 sm:inset-x-6">
        <div className="max-w-[46ch]">
          <span className="b-line mb-3 block h-px w-full origin-left bg-paper/40" />
          <div className="overflow-hidden">
            <p className="b-copy text-[0.95rem] leading-snug text-paper/80">
              {project.summary}
            </p>
          </div>
        </div>
        {href ? (
          <div className="overflow-hidden">
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="b-copy caps inline-block border-b-2 border-paper pb-1 text-sm transition-colors hover:border-ochre hover:text-ochre"
            >
              {project.links?.live ? "Open live ↗" : "View source ↗"}
            </a>
          </div>
        ) : null}
      </div>
    </div>
    </div>
  );
}

/** Projects still in progress, shown as a render queue. */
export function RenderQueue({
  projects,
  offset,
}: {
  projects: EngineeringProject[];
  offset: number;
}) {
  if (!projects.length) return null;
  return (
    <div className="bg-ink px-4 pb-24 pt-10 text-paper sm:px-6">
      <div className="flex items-baseline justify-between border-b border-paper/30 pb-3">
        <p className="caps text-sm">Render queue</p>
        <p className="mono text-paper/50">{projects.length} queued</p>
      </div>
      <ul>
        {projects.map((p, i) => (
          <li
            key={p.slug}
            className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-6 border-b border-paper/15 py-6 sm:grid-cols-[3rem_minmax(0,1fr)_16rem]"
          >
            <span className="mono text-paper/50">{pad(offset + i + 1)}</span>
            <span
              className="display text-[clamp(2rem,5vw,4.5rem)] italic leading-[0.9] text-transparent"
              style={{ WebkitTextStroke: "1.5px rgba(241,238,232,0.7)" }}
            >
              {p.title}
            </span>
            <span className="col-span-2 mt-3 sm:col-span-1 sm:mt-0">
              <span className="mono flex justify-between text-paper/50">
                <span>{p.type}</span>
                <span>Rendering…</span>
              </span>
              <span className="render-bar mt-2 block h-1.5 overflow-hidden bg-paper/10" />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
