"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useSite } from "@/lib/store";

const ContactScene = dynamic(() => import("@/components/scene/ContactScene"), {
  ssr: false,
});

/** WebGL layer over the contact section. Static tier keeps the plain links only. */
export function ContactStage({ sourceId }: { sourceId: string }) {
  const tier = useSite((s) => s.tier);
  const [source, setSource] = useState<HTMLElement | null>(null);

  useEffect(() => {
    let alive = true;
    void document.fonts.ready.then(() => {
      if (alive) setSource(document.getElementById(sourceId));
    });
    return () => {
      alive = false;
    };
  }, [sourceId]);

  if (tier === "static" || !source) return null;
  return (
    <div
      className="pointer-events-none absolute inset-0 z-10"
      aria-hidden="true"
    >
      <ContactScene eventSource={source} lite={tier === "lite"} />
    </div>
  );
}
