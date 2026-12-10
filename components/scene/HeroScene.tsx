"use client";

import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  PerformanceMonitor,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { scrollToTarget } from "@/lib/scroll";
import { siteStore } from "@/lib/store";
import { Clapperboard } from "./Clapperboard";
import { Keycap } from "./Keycap";

const PAPER = "#f1eee8";

/** Whole-rig mouse parallax + responsive scale so the composition fits any width. */
function Rig({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const width = useThree((s) => s.size.width);
  const scale = width < 640 ? 0.5 : width < 1024 ? 0.68 : 0.8;

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    g.rotation.y = THREE.MathUtils.damp(
      g.rotation.y,
      state.pointer.x * 0.12,
      3,
      dt,
    );
    g.rotation.x = THREE.MathUtils.damp(
      g.rotation.x,
      -state.pointer.y * 0.06,
      3,
      dt,
    );
  });

  return (
    <group ref={group} scale={scale}>
      {children}
    </group>
  );
}

/** Flags the first rendered frame so the 2D fallback can fade out. */
function ReadySignal() {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(() => siteStore.set({ sceneReady: true }));
  });
  useEffect(() => () => siteStore.set({ sceneReady: false }), []);
  return null;
}

function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer
        intensity={2.2}
        position={[0, 6, -2]}
        rotation-x={Math.PI / 2}
        scale={[12, 12, 1]}
      />
      <Lightformer
        intensity={1.4}
        position={[-6, 1, 3]}
        rotation-y={Math.PI / 2}
        scale={[5, 8, 1]}
      />
      <Lightformer
        intensity={1}
        position={[6, -1, 3]}
        rotation-y={-Math.PI / 2}
        scale={[5, 8, 1]}
      />
      <Lightformer form="ring" intensity={2} position={[3, 3, 7]} scale={2.5} />
    </Environment>
  );
}

const go = (selector: string, solo?: "v1" | "v2") => {
  if (solo) siteStore.set({ solo });
  requestAnimationFrame(() => scrollToTarget(selector));
};

export default function HeroScene({
  lite,
  eventSource,
}: {
  lite: boolean;
  eventSource: HTMLElement;
}) {
  const [active, setActive] = useState(true);
  const [dpr, setDpr] = useState(lite ? 1.5 : 1.75);

  // Only render while the hero is on screen.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setActive(entry.isIntersecting),
    );
    observer.observe(eventSource);
    return () => observer.disconnect();
  }, [eventSource]);

  return (
    <Canvas
      className="!pointer-events-none"
      frameloop={active ? "always" : "never"}
      dpr={[1, dpr]}
      camera={{ position: [0, 0, 10], fov: 32, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      eventSource={eventSource}
      eventPrefix="client"
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <ReadySignal />
      <ambientLight intensity={0.5} color={PAPER} />
      <directionalLight position={[4, 6, 8]} intensity={1.6} />
      <Studio />

      <Rig>
        <Float
          speed={1.1}
          rotationIntensity={0.18}
          floatIntensity={0.35}
          floatingRange={[-0.08, 0.08]}
        >
          <group position={[0.3, -0.45, 0]} rotation={[0.08, -0.32, 0.07]}>
            <Clapperboard />
          </group>
        </Float>

        {/* Three caps only: contact, edits, code. */}
        <Keycap
          position={[-3.6, 1.1, 0.4]}
          tilt={[0.2, 0.35, -0.18]}
          color="#d3362b"
          glyph="rec"
          glyphColor="#f6f1ea"
          onSelect={() => go("#contact")}
        />
        <Keycap
          position={[3.7, 1.0, -0.4]}
          tilt={[0.1, -0.4, 0.2]}
          color="#121110"
          glyph="play"
          glyphColor="#f1eee8"
          speed={1.7}
          onSelect={() => go("#work", "v1")}
        />
        <Keycap
          position={[3.1, -1.5, 0.8]}
          tilt={[-0.2, -0.3, -0.12]}
          color="#ebe6dd"
          glyph="code"
          glyphColor="#121110"
          speed={1.2}
          onSelect={() => go("#work", "v2")}
        />
      </Rig>

      {lite ? null : (
        <ContactShadows
          position={[0, -2.6, 0]}
          opacity={0.32}
          scale={14}
          blur={2.8}
          far={5}
          resolution={256}
          color="#3a342c"
        />
      )}
    </Canvas>
  );
}
