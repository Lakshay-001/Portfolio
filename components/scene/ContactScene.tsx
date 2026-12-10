"use client";

import {
  ContactShadows,
  Environment,
  Lightformer,
  RoundedBox,
} from "@react-three/drei";
import {
  Canvas,
  type ThreeEvent,
  useFrame,
  useThree,
} from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { contacts } from "@/data/site";
import { KeycapBody } from "./Keycap";
import { type Glyph, passTexture } from "./textures";

/*
  Scene 03 — contact.
  The hero's four keycaps drop onto a shelf and become the contact links;
  a crew pass swings from the top edge and can be flicked and spun.
*/

const PAPER = "#f1eee8";
const TAU = Math.PI * 2;

type Key = {
  label: string;
  href: string;
  color: string;
  glyph: Glyph;
  glyphColor: string;
};

const KEY_STYLE: Record<string, Omit<Key, "label" | "href">> = {
  Email: { color: "#d3362b", glyph: "rec", glyphColor: "#f6f1ea" },
  Instagram: { color: "#121110", glyph: "play", glyphColor: "#f1eee8" },
  Discord: { color: "#c98a2b", glyph: "braces", glyphColor: "#121110" },
  GitHub: { color: "#ebe6dd", glyph: "code", glyphColor: "#121110" },
};

const KEYS: Key[] = contacts
  .filter((c) => KEY_STYLE[c.label])
  .map((c) => ({ label: c.label, href: c.href, ...KEY_STYLE[c.label] }));

const open = (href: string) => {
  if (href.startsWith("http"))
    window.open(href, "_blank", "noopener,noreferrer");
  else window.location.href = href;
};

/** Shared drop clock: set when the section first scrolls into view. */
type Drop = { current: number | null };

function FallingKey({
  spec,
  index,
  x,
  floor,
  dropRef,
}: {
  spec: Key;
  index: number;
  x: number;
  floor: number;
  dropRef: Drop;
}) {
  const outer = useRef<THREE.Group>(null);
  const cap = useRef<THREE.Group>(null);
  const hovered = useRef(false);
  const press = useRef(0);
  const sim = useRef({
    y: floor + 9,
    vy: 0,
    spinX: 0,
    spinZ: 0,
    wx: 3 - index * 1.7,
    wz: -2 + index * 1.3,
    landed: false,
  });
  const rest = useMemo<[number, number, number]>(
    () => [-0.28, (index - 1.5) * -0.14, (index % 2 ? -1 : 1) * 0.08],
    [index],
  );

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const g = outer.current;
    const c = cap.current;
    if (!g || !c) return;
    const s = sim.current;
    const t = dropRef.current;
    const started = t !== null && state.clock.elapsedTime - t > index * 0.14;

    if (started && !s.landed) {
      s.vy -= 28 * dt;
      s.y += s.vy * dt;
      s.spinX += s.wx * dt;
      s.spinZ += s.wz * dt;
      if (s.y <= floor) {
        s.y = floor;
        s.vy = -s.vy * 0.34;
        s.wx *= 0.4;
        s.wz *= 0.4;
        if (s.vy < 1.2) {
          s.vy = 0;
          s.landed = true;
        }
      }
    }
    if (s.landed) {
      s.spinX = THREE.MathUtils.damp(s.spinX, 0, 6, dt);
      s.spinZ = THREE.MathUtils.damp(s.spinZ, 0, 6, dt);
    }

    press.current = THREE.MathUtils.damp(press.current, 0, 10, dt);
    const lift = s.landed && hovered.current ? 0.28 : 0;
    g.position.set(x, s.y + lift - press.current * 0.2, 0);
    g.visible = started || s.landed;

    const { x: px, y: py } = state.pointer;
    c.rotation.x = rest[0] + s.spinX - (s.landed ? py * 0.25 : 0);
    c.rotation.y = rest[1] + (s.landed ? px * 0.35 : 0);
    c.rotation.z = rest[2] + s.spinZ;
    c.scale.setScalar(
      THREE.MathUtils.damp(c.scale.x, hovered.current ? 1.08 : 1, 8, dt),
    );
  });

  return (
    <group ref={outer} visible={false}>
      <group
        ref={cap}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          hovered.current = true;
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hovered.current = false;
          document.body.style.cursor = "";
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          press.current = 1;
          open(spec.href);
        }}
      >
        <KeycapBody
          color={spec.color}
          glyph={spec.glyph}
          glyphColor={spec.glyphColor}
        />
      </group>
    </group>
  );
}

/** Crew pass on a lanyard: a damped pendulum that also spins about its strap. */
function CrewPass({
  anchor,
  length,
  dropRef,
}: {
  anchor: [number, number];
  length: number;
  dropRef: Drop;
}) {
  const pivot = useRef<THREE.Group>(null);
  const card = useRef<THREE.Group>(null);
  const front = useMemo(() => passTexture("front"), []);
  const back = useMemo(() => passTexture("back"), []);
  useEffect(
    () => () => {
      front.dispose();
      back.dispose();
    },
    [front, back],
  );
  const sim = useRef({
    a: 0.5,
    va: 0,
    spin: 0,
    vs: 0,
    kicked: false,
    lastX: 0,
  });
  const viewport = useThree((s) => s.viewport);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const s = sim.current;
    if (!s.kicked && dropRef.current !== null) {
      s.kicked = true;
      s.va = -1.6;
    }

    // Pointer passing near the card pushes it.
    const px = (state.pointer.x * viewport.width) / 2;
    const py = (state.pointer.y * viewport.height) / 2;
    const cx = anchor[0] + Math.sin(s.a) * length;
    const cy = anchor[1] - Math.cos(s.a) * length;
    const near = Math.hypot(px - cx, py - cy) < 1.4;
    const dx = px - s.lastX;
    s.lastX = px;
    if (near && Math.abs(dx) < 1) s.va += dx * 2.2;

    s.va += (-(9.8 / length) * Math.sin(s.a) - 1.1 * s.va) * dt;
    s.a += s.va * dt;
    // Spin settles on the nearest whole turn, so the front faces out again.
    const target = Math.round(s.spin / TAU) * TAU;
    s.vs += (-10 * (s.spin - target) - 2.2 * s.vs) * dt;
    s.spin += s.vs * dt;

    if (pivot.current) {
      pivot.current.rotation.z = s.a;
      pivot.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.7) * 0.05;
    }
    if (card.current) card.current.rotation.y = s.spin + s.va * 0.25;
  });

  const flick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    sim.current.vs += 16;
    sim.current.va += 0.6;
  };

  return (
    <group position={[anchor[0], anchor[1], -0.6]}>
      <group ref={pivot}>
        {/* Lanyard strap, running up past the top edge. */}
        <mesh position={[0, -length / 2 + 0.6, 0]}>
          <boxGeometry args={[0.16, length + 1.2, 0.02]} />
          <meshStandardMaterial color="#d3362b" roughness={0.7} />
        </mesh>
        {/* Metal clip. */}
        <mesh position={[0, -length + 0.08, 0.02]}>
          <boxGeometry args={[0.26, 0.2, 0.06]} />
          <meshStandardMaterial
            color="#b9b4ac"
            metalness={0.9}
            roughness={0.25}
          />
        </mesh>
        <group ref={card} position={[0, -length - 0.95, 0]}>
          <group
            onClick={flick}
            onPointerOver={() => (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            <RoundedBox args={[1.42, 1.98, 0.03]} radius={0.06} smoothness={4}>
              <meshPhysicalMaterial
                color="#e9e5de"
                roughness={0.3}
                clearcoat={1}
                clearcoatRoughness={0.2}
              />
            </RoundedBox>
            <mesh position={[0, 0, 0.017]}>
              <planeGeometry args={[1.34, 1.88]} />
              <meshBasicMaterial map={front} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, -0.017]} rotation-y={Math.PI}>
              <planeGeometry args={[1.34, 1.88]} />
              <meshBasicMaterial map={back} toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/** Starts the drop on the first rendered frame where the section is properly in view. */
function DropTrigger({
  inViewRef,
  dropRef,
}: {
  inViewRef: { current: boolean };
  dropRef: Drop;
}) {
  useFrame((state) => {
    if (dropRef.current === null && inViewRef.current)
      dropRef.current = state.clock.elapsedTime;
  });
  return null;
}

function Layout({ dropRef }: { dropRef: Drop }) {
  const { width, height } = useThree((s) => s.viewport);
  const narrow = width < 7;
  const spacing = narrow ? width / 4.3 : 1.45;
  const scale = narrow ? spacing * 0.66 : 0.78;
  const floor = -height / 2 + height * (narrow ? 0.36 : 0.37);
  const startX = narrow ? -spacing * 1.5 : -width / 2 + width * 0.12;
  const passX = narrow ? width * 0.28 : width * 0.3;
  const passScale = narrow ? 0.6 : 1.2;

  return (
    <>
      <group scale={scale}>
        {KEYS.map((spec, i) => (
          <FallingKey
            key={spec.label}
            spec={spec}
            index={i}
            x={(startX + i * spacing) / scale}
            floor={floor / scale}
            dropRef={dropRef}
          />
        ))}
      </group>
      <group scale={passScale}>
        <CrewPass
          anchor={[passX / passScale, height / 2 / passScale + 0.2]}
          length={narrow ? 1.6 : 1.7}
          dropRef={dropRef}
        />
      </group>
      <ContactShadows
        position={[0, floor - 0.45 * scale, 0]}
        opacity={0.3}
        scale={width}
        blur={2.4}
        far={3}
        resolution={256}
        color="#3a342c"
      />
    </>
  );
}

export default function ContactScene({
  eventSource,
  lite,
}: {
  eventSource: HTMLElement;
  lite: boolean;
}) {
  const [active, setActive] = useState(false);
  const dropRef = useRef<number | null>(null);
  const inViewRef = useRef(false);

  // Render only while visible; start the drop the first time the section is properly in view.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setActive(entry.isIntersecting);
        inViewRef.current = entry.intersectionRatio > 0.3;
      },
      { threshold: [0, 0.3, 0.6] },
    );
    observer.observe(eventSource);
    return () => observer.disconnect();
  }, [eventSource]);

  return (
    <Canvas
      className="!pointer-events-none"
      frameloop={active ? "always" : "never"}
      dpr={[1, lite ? 1 : 1.75]}
      camera={{ position: [0, 0, 12], fov: 30, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      eventSource={eventSource}
      eventPrefix="client"
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <ambientLight intensity={0.5} color={PAPER} />
      <directionalLight position={[4, 6, 8]} intensity={1.6} />
      <Environment resolution={256} frames={1}>
        <Lightformer
          intensity={2.2}
          position={[0, 6, -2]}
          rotation-x={Math.PI / 2}
          scale={[12, 12, 1]}
        />
        <Lightformer
          intensity={1.2}
          position={[-6, 1, 3]}
          rotation-y={Math.PI / 2}
          scale={[5, 8, 1]}
        />
        <Lightformer
          form="ring"
          intensity={2}
          position={[3, 3, 7]}
          scale={2.5}
        />
      </Environment>
      <DropTrigger inViewRef={inViewRef} dropRef={dropRef} />
      <Layout dropRef={dropRef} />
    </Canvas>
  );
}
