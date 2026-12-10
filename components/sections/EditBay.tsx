"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useSite } from "@/lib/store";

// three / R3F only load where the device will render them.
const StudioRoom = dynamic(() => import("@/components/scene/StudioRoom"), {
  ssr: false,
});

/**
 * Wraps About and the Reel. One sticky 3D room sits behind both: About's panels scroll over it,
 * then the camera flies into the laptop on its desk and the reel plays on that screen.
 */
export function EditBay({ children }: { children: React.ReactNode }) {
  const tier = useSite((s) => s.tier);
  const [wrapper, setWrapper] = useState<HTMLDivElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer = 0;
    // Canvas textures draw text in the page fonts.
    void document.fonts.ready.then(() => {
      // Let the hero get on screen before building a second scene.
      timer = window.setTimeout(() => {
        if (alive) setFontsReady(true);
      }, 900);
    });
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={setWrapper} className="relative">
      {tier !== "static" && fontsReady && wrapper ? (
        <div
          aria-hidden="true"
          className="pointer-events-none sticky top-0 z-0 -mb-[100svh] h-[100svh]"
        >
          <StudioRoom wrapper={wrapper} lite={tier === "lite"} />
        </div>
      ) : null}
      {children}
    </div>
  );
}
