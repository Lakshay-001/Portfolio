import type { ContactLink, Step } from "./types";

export const navItems = [
  { href: "/#about", label: "About" },
  { href: "/#work", label: "Work" },
  { href: "/#contact", label: "Contact" },
];

export const approach: Step[] = [
  {
    label: "01",
    title: "Hook architecture",
    text: "The first seconds are treated like the trailer for the whole edit.",
  },
  {
    label: "02",
    title: "Rhythm over effects",
    text: "Motion, depth, overlays, and pacing built around energy, not clutter.",
  },
  {
    label: "03",
    title: "Platform-native delivery",
    text: "Reels, promos, event recaps, trailers, creator edits, and longer stories.",
  },
  {
    label: "04",
    title: "Clean revision flow",
    text: "Organized feedback, tidy versions, and polished final exports.",
  },
];

export const contacts: ContactLink[] = [
  {
    label: "Email",
    value: "legendarium.edits@gmail.com",
    note: "Projects and inquiries",
    href: "mailto:legendarium.edits@gmail.com",
  },
  {
    label: "Instagram",
    value: "@why.lakshay",
    note: "Fastest reply",
    href: "https://www.instagram.com/why.lakshay/",
  },
  {
    label: "Discord",
    value: "Direct chat",
    note: "Quick project conversations",
    href: "https://discord.com/users/748101825626112081",
  },
  {
    label: "GitHub",
    value: "Lakshay-001",
    note: "Code and builds",
    href: "https://github.com/Lakshay-001",
  },
];

/** About → ID card. Optional fields only render when filled in. */
export const profile: {
  name: string;
  studio: string;
  role: string;
  age?: string;
  from?: string;
} = {
  name: "Lakshay",
  studio: "Legendarium",
  role: "Editor / Engineer",
};

/**
 * About → Skills, drawn as tracks on an edit timeline (not proficiency bars).
 * `at` and `len` place the clip on the track, in % of its width — purely visual.
 */
export const skillTracks = [
  { track: "V1", label: "Video editing", at: 0, len: 78, color: "#d3362b" },
  { track: "V2", label: "Motion graphics", at: 14, len: 52, color: "#c98a2b" },
  { track: "V3", label: "Event films", at: 30, len: 46, color: "#121110" },
  { track: "C1", label: "Frontend", at: 8, len: 62, color: "#121110" },
  {
    track: "C2",
    label: "3D & creative code",
    at: 38,
    len: 54,
    color: "#c98a2b",
  },
];
