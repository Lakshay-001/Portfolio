import type { Edit } from "./types";

/*
  Adding a video:
  1. In Google Drive, set sharing to "Anyone with the link".
  2. Copy the id from the link: drive.google.com/file/d/<THIS PART>/view
  3. Append an entry below. Numbering, filters and the thumbnail are automatic.
     Set orientation: "portrait" for vertical reels.
  4. If the hover preview shows a black frame, set driveThumb: false (or add a `poster` still).
  5. Optional: a 5–8s clip at public/media/edits/<slug>/preview.mp4, set as `preview`.
     It plays in the reel when there is no `full`, and in the Work list's hover preview:
     ffmpeg -ss 8 -i edit.mp4 -t 7 -vf scale=960:-2 -c:v libx264 -crf 28 -c:a aac -b:a 96k -movflags +faststart preview.mp4
     (use scale=480:-2 for vertical reels)
  6. Optional: a full-length web copy at public/media/edits/<slug>/full.mp4, set as `full`.
     The reel frame plays this whole video, starting at `start` (seconds) — pick the best moment.
     The player then uses it instead of the Drive embed (faster, no Drive UI):
     ffmpeg -i edit.mp4 -vf scale=-2:720 -c:v libx264 -crf 25 -c:a aac -b:a 128k -movflags +faststart full.mp4
     (use scale=720:-2 for vertical reels)
*/
export const edits: Edit[] = [
  {
    slug: "college-fest",
    title: "College Fest",
    format: "Social hype cut",
    description:
      "A high-energy campus cut built around fast hooks, crowd rhythm, and impact frames.",
    tags: ["Hype", "Reels", "Motion"],
    driveId: "1PbSCv4zSKKE27cFUhEFq3Z8QT9DhOVHx",
    preview: "/media/edits/college-fest/preview.mp4",
    full: "/media/edits/college-fest/full.mp4",
    start: 24,
    poster: "/media/edits/college-fest/poster.jpg",
  },
  {
    slug: "corporate",
    title: "Corporate",
    format: "Brand reel",
    description:
      "A clean brand-safe reel with polished pacing and a sharp commercial finish.",
    tags: ["Corporate", "Reels"],
    driveId: "1oypuBG6Cmrf2A6dd4eiq3IV5QqIj24s6",
    preview: "/media/edits/corporate/preview.mp4",
    full: "/media/edits/corporate/full.mp4",
    start: 0,
    orientation: "portrait",
  },
  {
    slug: "tedx",
    title: "TEDx Event",
    format: "Event film",
    description:
      "Speaker-led event coverage shaped for clarity, momentum, and recall.",
    tags: ["Events", "Speakers"],
    driveId: "1_wPUuv3KTPE0dwxbXagYP6W1eiOitZkn",
    preview: "/media/edits/tedx/preview.mp4",
    full: "/media/edits/tedx/full.mp4",
    start: 8.13,
    poster: "/media/edits/tedx/poster.jpg",
  },
  {
    slug: "lla",
    title: "LLA Intro",
    format: "Intro sequence",
    description:
      "An event intro with restrained motion, clean beats, and a crisp reveal structure.",
    tags: ["Events", "Intro"],
    driveId: "1TfI5ZG5f5m6LWTh7whTJhkKFnZqQFoSc",
    preview: "/media/edits/lla/preview.mp4",
    full: "/media/edits/lla/full.mp4",
    start: 0,
  },
  {
    slug: "mark-bhatia",
    title: "Mark Bhatia",
    format: "Lyrical reel",
    description:
      "A lyrical short edit with timing-led transitions and smooth emotional pacing.",
    tags: ["Reels", "Lyrical"],
    driveId: "1-uhnAQy5ifntAPoPm7ykb9CYECx476ll",
    preview: "/media/edits/mark-bhatia/preview.mp4",
    full: "/media/edits/mark-bhatia/full.mp4",
    start: 8.79,
    orientation: "portrait",
  },
  {
    slug: "seedhe-maut",
    title: "Seedhe Maut",
    format: "Motion reel",
    description:
      "A motion-led creator cut with sharper beats, kinetic graphics, and punchy movement.",
    tags: ["Reels", "Motion"],
    driveId: "11QIsPMVLI7B_8DjI_IxyE_tYYKHIadLW",
    preview: "/media/edits/seedhe-maut/preview.mp4",
    full: "/media/edits/seedhe-maut/full.mp4",
    start: 2.92,
    orientation: "portrait",
  },
  {
    slug: "damru",
    title: "DJ Shubang × Damru",
    format: "Artist hype promo",
    description:
      "A countdown promo for DJ Shubang's live set at Damru, cut hard to the beat with bold kinetic type.",
    tags: ["Hype", "Events", "Motion"],
    driveId: "1jzrTkQo4tKTAfd1fZDeg3hdmPWISwt0y",
    preview: "/media/edits/damru/preview.mp4",
    full: "/media/edits/damru/full.mp4",
    start: 7,
    poster: "/media/edits/damru/poster.jpg",
  },
  {
    slug: "genz-pro",
    title: "GenZ Pro",
    format: "Protest montage",
    description:
      "A news-footage montage paced around voices, slogans and on-screen captions, with a rising rhythm of cuts.",
    tags: ["Documentary", "Motion"],
    driveId: "1tS4lQasi6A0gZ-HIkVEJwPvo96Y3e9o8",
    preview: "/media/edits/genz-pro/preview.mp4",
    full: "/media/edits/genz-pro/full.mp4",
    start: 50.1,
    poster: "/media/edits/genz-pro/poster.jpg",
  },
  {
    slug: "quantica",
    title: "Quantica",
    format: "Esports fest teaser",
    description:
      "A teaser for the Quantica esports fest: glitching TV screens, sim racing and crowd shots building to the reveal.",
    tags: ["Events", "Hype"],
    driveId: "16NT5Sv4EdGoC_OIjW6uK87XZ9jni3FAi",
    preview: "/media/edits/quantica/preview.mp4",
    full: "/media/edits/quantica/full.mp4",
    start: 0,
    poster: "/media/edits/quantica/poster.jpg",
  },
];

export const driveEmbed = (edit: Edit) =>
  `https://drive.google.com/file/d/${edit.driveId}/preview`;

/**
 * Poster for an edit: a local still if set, otherwise Drive's auto thumbnail (its first frame).
 * Returns undefined when neither is usable; the UI then shows a typographic card.
 */
export const driveThumb = (edit: Edit) =>
  edit.poster ??
  (edit.driveThumb === false
    ? undefined
    : `https://drive.google.com/thumbnail?id=${edit.driveId}&sz=w800`);

/** Category filters, derived from tags so new videos extend them automatically. */
export const editCategories = (() => {
  const counts = new Map<string, number>();
  for (const edit of edits)
    for (const tag of edit.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, n]) => n > 1)
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag);
})();
