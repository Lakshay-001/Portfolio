import type { EngineeringProject } from "./types";

// Replace the "slot" entries with real projects as they're ready.
export const engineering: EngineeringProject[] = [
  {
    slug: "legendarium-portfolio",
    title: "Legendarium Portfolio",
    type: "Web / Creative Tech",
    summary:
      "This site: a statically exported Next.js app where a scroll-driven timeline assembles the page, with WebGL and 2D fallbacks.",
    stack: ["Next.js", "TypeScript", "Three.js", "GSAP", "Tailwind"],
    links: { repo: "https://github.com/Lakshay-001/Portfolio" },
    status: "live",
  },
  {
    slug: "slot-systems",
    title: "Systems project",
    type: "Full-Stack",
    summary:
      "Reserved for an end-to-end build: API, data model, and the interface on top of it.",
    stack: [],
    status: "slot",
  },
  {
    slug: "slot-workflow",
    title: "Workflow tooling",
    type: "Automation",
    summary:
      "Reserved for scripts and pipelines that speed up editing and content delivery.",
    stack: [],
    status: "slot",
  },
];
