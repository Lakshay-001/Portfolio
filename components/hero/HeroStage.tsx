"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useSite } from "@/lib/store";
import { HeroFallback } from "./HeroFallback";

// three / R3F only load on devices that will actually render them.
const HeroScene = dynamic(() => import("@/components/scene/HeroScene"), { ssr: false });

/** Layer between the back and front headline: 2D fallback, upgraded to WebGL when the device allows. */
export function HeroStage({ sourceId }: { sourceId: string }) {
  const tier = useSite((s) => s.tier);
  const sceneReady = useSite((s) => s.sceneReady);
  const [source, setSource] = useState<HTMLElement | null>(null);

  useEffect(() => {
    let alive = true;
    // Canvas textures draw text, so wait for the web fonts before mounting the scene.
    void document.fonts.ready.then(() => {
      if (alive) setSource(document.getElementById(sourceId));
    });
    return () => {
      alive = false;
    };
  }, [sourceId]);

  const use3D = tier !== "static" && source;

  return (
    <div className="absolute inset-0">
      <div className={`absolute inset-0 transition-opacity duration-700 ${sceneReady ? "opacity-0" : "opacity-100"}`}>
        <HeroFallback />
      </div>
      {use3D ? (
        <div className={`absolute inset-0 transition-opacity duration-700 ${sceneReady ? "opacity-100" : "opacity-0"}`}>
          <HeroScene lite={tier === "lite"} eventSource={source} />
        </div>
      ) : null}
    </div>
  );
}
