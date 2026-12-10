/** Work tracks. V1 = video editing, V2 = full-stack engineering. */
export type TrackId = "v1" | "v2";

/**
 * One video edit. To add a new one, append an entry to data/edits.ts —
 * only `driveId` is needed for media: the player and thumbnail are derived from it.
 */
export type Edit = {
  slug: string;
  title: string;
  format: string;
  description: string;
  /** Used for the category filter on the work list. */
  tags: string[];
  /** The id from a Google Drive share link: drive.google.com/file/d/<driveId>/view */
  driveId: string;
  /** Vertical reels (9:16) vs. landscape (16:9). Defaults to landscape. */
  orientation?: "portrait" | "landscape";
  /** Set false when Drive's auto thumbnail is unusable (e.g. a black first frame). */
  driveThumb?: boolean;
  /** Optional local still, e.g. /media/edits/<slug>/poster.jpg — overrides the Drive thumbnail. */
  poster?: string;
  /** Optional 5–8s clip (with sound) that autoplays in the reel, e.g. /media/edits/<slug>/preview.mp4 */
  preview?: string;
  /** Second the reel frame starts the full video at (its strongest moment). Defaults to 0. */
  start?: number;
  /** Optional full-length web MP4 for the player, e.g. /media/edits/<slug>/full.mp4. Falls back to the Drive player. */
  full?: string;
  /** Optional runtime in seconds; shown as timecode when present. */
  duration?: number;
  year?: number;
};

export type EngineeringProject = {
  slug: string;
  title: string;
  type: string;
  summary: string;
  stack: string[];
  links?: { repo?: string; live?: string };
  /** "slot" marks a reserved row waiting for a real project. */
  status: "live" | "slot";
};

export type Step = {
  label: string;
  title: string;
  text: string;
};

export type ContactLink = {
  label: string;
  value: string;
  note: string;
  href: string;
};
