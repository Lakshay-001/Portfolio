"use client";

import { driveEmbed, edits } from "@/data/edits";
import { siteStore, useSite } from "@/lib/store";
import { VideoLightbox } from "./VideoLightbox";

const pad = (n: number) => String(n).padStart(2, "0");

/** The one video lightbox on the page. Any section opens it with siteStore.set({ playing: slug }). */
export function EditPlayer() {
  const slug = useSite((s) => s.playing);
  const index = edits.findIndex((e) => e.slug === slug);
  const edit = index >= 0 ? edits[index] : null;

  return (
    <VideoLightbox
      open={edit !== null}
      onClose={() => siteStore.set({ playing: null })}
      title={edit?.title ?? ""}
      src={edit ? driveEmbed(edit) : ""}
      video={edit?.full}
      poster={edit?.poster}
      portrait={edit?.orientation === "portrait"}
      meta={edit ? `V1 · ${pad(index + 1)} · ${edit.format}` : ""}
    />
  );
}
