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
  const [near, setNear] = useState(false);

  useEffect(() => {
    let alive = true;
    void document.fonts.ready.then(() => {
      if (alive) setSource(document.getElementById(sourceId));
    });
    return () => {
      alive = false;
    };
  }, [sourceId]);

  // Load and build the scene only as the section approaches.
  useEffect(() => {
    if (!source) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120% 0px" },
    );
    observer.observe(source);
    return () => observer.disconnect();
  }, [source]);

  if (tier === "static" || !source || !near) return null;
  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 [@media(max-height:500px)]:hidden"
      aria-hidden="true"
    >
      <ContactScene eventSource={source} lite={tier === "lite"} />
    </div>
  );
}
