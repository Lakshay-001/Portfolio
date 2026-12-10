"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { profile, skillTracks } from "@/data/site";
import { useSite } from "@/lib/store";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** A profile panel with a folder tab, like a bin in an editing app. */
function Panel({
  label,
  meta,
  children,
}: {
  label: string;
  meta?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="a-panel relative mt-9 border-[1.5px] border-ink bg-paper">
      <div className="absolute -top-[1.7rem] left-[-1.5px] flex items-end">
        <span className="caps rounded-t-[3px] bg-ink px-3 pb-1 pt-1.5 text-xs text-paper">
          {label}
        </span>
      </div>
      {meta ? (
        <span className="mono absolute right-3 top-2 text-[0.7rem] text-ink-faint">
          {meta}
        </span>
      ) : null}
      <div className="p-5">{children}</div>
    </div>
  );
}

const ID_FIELDS = (
  [
    ["Name", profile.name],
    ["Studio", profile.studio],
    ["Role", profile.role],
    ["Age", profile.age],
    ["From", profile.from],
  ] as [string, string | undefined][]
).filter((f): f is [string, string] => Boolean(f[1]));

const ABOUT_LINES = [
  {
    icon: <span className="size-2.5 rounded-full bg-rec" />,
    text: "The editor behind Legendarium: reels, promos, event films and long-form, cut for the platform they live on.",
  },
  {
    icon: <span className="text-[0.7rem]">▶</span>,
    text: "Every cut starts with the hook. Rhythm over effects, pacing that keeps people watching to the end.",
  },
  {
    icon: <span className="mono text-[0.65rem]">{"</>"}</span>,
    text: "Also a full-stack engineer, building for the web and the tools that speed up the edit.",
  },
];

export function IntroSection() {
  const root = useRef<HTMLElement>(null);
  const tier = useSite((s) => s.tier);
  const animate = tier !== "static";

  useGSAP(
    () => {
      if (!animate) return;
      gsap.fromTo(
        ".a-panel",
        { x: -40, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.15,
          ease: "expo.out",
          scrollTrigger: { trigger: ".a-panels", start: "top 75%" },
        },
      );
      gsap.fromTo(
        ".a-clip",
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1.1,
          stagger: 0.1,
          ease: "expo.out",
          scrollTrigger: { trigger: ".a-tracks", start: "top 80%" },
        },
      );
      gsap.fromTo(
        ".a-playhead",
        { left: "0%" },
        {
          left: "100%",
          ease: "none",
          scrollTrigger: {
            trigger: ".a-tracks",
            start: "top 85%",
            end: "bottom 25%",
            scrub: 0.6,
          },
        },
      );
    },
    { scope: root, dependencies: [animate] },
  );

  return (
    <section
      ref={root}
      id="about"
      className="relative z-10 scroll-mt-4 overflow-x-clip px-4 pb-24 pt-28 sm:px-10 sm:pb-32 sm:pt-36 lg:px-16"
    >
      <p className="caps flex items-center gap-2 text-sm">
        <span
          className="rec-dot size-2 rounded-full bg-rec"
          aria-hidden="true"
        />
        Scene 00 — About
      </p>
      <h2 className="display mt-6 text-[clamp(3.5rem,10vw,10rem)]">
        The edit bay
      </h2>

      {/* The 3D edit bay (EditBay) sits behind; on desktop it fills the space to the right. */}
      <div className="mt-8 md:max-w-[26rem]">
        {animate ? (
          <div aria-hidden="true" className="h-[48svh] md:hidden" />
        ) : null}
        <div className="a-panels">
          <Panel label="ID" meta="REC ●">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {ID_FIELDS.map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="mono text-[0.7rem] text-ink-dim">{k}</dt>
                  <dd className="caps mt-1 break-words text-base">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel label="Skills" meta="Timeline">
            <div className="a-tracks relative">
              <ul className="flex flex-col gap-2.5">
                {skillTracks.map((s) => (
                  <li
                    key={s.track}
                    className="grid grid-cols-[1.8rem_minmax(0,1fr)] items-center gap-3"
                  >
                    <span className="mono text-[0.7rem] text-ink-dim">
                      {s.track}
                    </span>
                    <span className="relative block h-7 bg-paper-2">
                      <span
                        className="a-clip absolute inset-y-0 flex origin-left items-center overflow-hidden px-2"
                        style={{
                          left: `${s.at}%`,
                          width: `${s.len}%`,
                          background: s.color,
                        }}
                      >
                        <span
                          className="caps truncate text-[0.72rem]"
                          style={{
                            color:
                              s.color === "#121110" ? "#f1eee8" : "#121110",
                          }}
                        >
                          {s.label}
                        </span>
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[-6px] left-[calc(1.8rem+0.75rem)] right-0"
              >
                <span
                  className="a-playhead absolute inset-y-0 w-[2px] bg-rec"
                  style={{ left: "35%" }}
                />
              </div>
            </div>
          </Panel>

          <Panel label="About">
            <ul className="flex flex-col gap-4">
              {ABOUT_LINES.map((line, i) => (
                <li
                  key={i}
                  className="grid grid-cols-[2rem_minmax(0,1fr)] items-start gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="flex size-8 items-center justify-center border-[1.5px] border-ink"
                  >
                    {line.icon}
                  </span>
                  <p className="text-sm leading-relaxed text-ink-dim">
                    {line.text}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </section>
  );
}
