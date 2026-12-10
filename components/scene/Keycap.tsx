"use client";

import { Float, RoundedBox } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useSite } from "@/lib/store";
import { type Glyph, glyphTexture } from "./textures";

/** The cap itself: glossy rounded body with the glyph printed on the top face. */
export function KeycapBody({
  color,
  glyph,
  glyphColor,
}: {
  color: string;
  glyph: Glyph;
  glyphColor: string;
}) {
  const lite = useSite((s) => s.tier) === "lite";
  const texture = useMemo(
    () => glyphTexture(glyph, glyphColor),
    [glyph, glyphColor],
  );
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <>
      <RoundedBox args={[1, 1, 0.56]} radius={0.17} smoothness={lite ? 3 : 5}>
        {lite ? (
          <meshStandardMaterial color={color} roughness={0.2} />
        ) : (
          <meshPhysicalMaterial
            color={color}
            roughness={0.22}
            clearcoat={1}
            clearcoatRoughness={0.12}
          />
        )}
      </RoundedBox>
      <mesh position={[0, 0, 0.281]}>
        <planeGeometry args={[0.74, 0.74]} />
        <meshBasicMaterial map={texture} transparent toneMapped={false} />
      </mesh>
    </>
  );
}

/** Glossy floating keycap. Leans toward the cursor, lifts on hover, presses on click. */
export function Keycap({
  position,
  color,
  glyph,
  glyphColor,
  tilt = [0, 0, 0],
  speed = 1.4,
  onSelect,
}: {
  position: [number, number, number];
  color: string;
  glyph: Glyph;
  glyphColor: string;
  tilt?: [number, number, number];
  speed?: number;
  onSelect?: () => void;
}) {
  const cap = useRef<THREE.Group>(null);
  const hovered = useRef(false);
  const press = useRef(0);
  useFrame((state, dt) => {
    const g = cap.current;
    if (!g) return;
    const { x, y } = state.pointer;
    g.rotation.x = THREE.MathUtils.damp(
      g.rotation.x,
      tilt[0] - y * 0.35,
      4,
      dt,
    );
    g.rotation.y = THREE.MathUtils.damp(
      g.rotation.y,
      tilt[1] + x * 0.45,
      4,
      dt,
    );
    press.current = THREE.MathUtils.damp(press.current, 0, 10, dt);
    const lift = hovered.current ? 0.25 : 0;
    g.position.z = THREE.MathUtils.damp(
      g.position.z,
      lift - press.current * 0.35,
      8,
      dt,
    );
    g.scale.setScalar(
      THREE.MathUtils.damp(g.scale.x, hovered.current ? 1.08 : 1, 8, dt),
    );
  });

  const over = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    hovered.current = true;
    if (onSelect) document.body.style.cursor = "pointer";
  };
  const out = () => {
    hovered.current = false;
    document.body.style.cursor = "";
  };
  const click = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    press.current = 1;
    onSelect?.();
  };

  return (
    <Float
      speed={speed}
      rotationIntensity={0.35}
      floatIntensity={0.7}
      floatingRange={[-0.12, 0.12]}
    >
      <group position={position} rotation={tilt}>
        <group
          ref={cap}
          onPointerOver={over}
          onPointerOut={out}
          onClick={click}
        >
          <KeycapBody color={color} glyph={glyph} glyphColor={glyphColor} />
        </group>
      </group>
    </Float>
  );
}
