"use client";

import { RoundedBox } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { scrollProgress } from "@/lib/store";
import { slateTexture, stripeTexture } from "./textures";

const W = 3.2;
const BODY_H = 2.1;
const D = 0.16;
const BAR_H = 0.36;
const OPEN = 0.46;

/**
 * Procedural clapperboard. The arm snaps shut ("cut") on click and the first time the page scrolls,
 * then eases back open.
 */
export function Clapperboard() {
  const arm = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const target = useRef(OPEN);
  const punch = useRef(0);
  const reopenTimer = useRef<number | undefined>(undefined);

  const textures = useMemo(
    () => ({
      slate: slateTexture(),
      bar: stripeTexture(false),
      arm: stripeTexture(true),
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(textures).forEach((t) => t.dispose());
      window.clearTimeout(reopenTimer.current);
    },
    [textures],
  );

  const clap = () => {
    target.current = 0;
    window.clearTimeout(reopenTimer.current);
    reopenTimer.current = window.setTimeout(() => {
      target.current = OPEN;
    }, 520);
  };

  // Clap once when the visitor starts scrolling.
  useEffect(() => {
    let fired = false;
    return scrollProgress.subscribe((p) => {
      if (!fired && p > 0.004) {
        fired = true;
        clap();
      }
    });
  }, []);

  useFrame((_, dt) => {
    const a = arm.current;
    const b = body.current;
    if (!a || !b) return;
    const closing = target.current < a.rotation.z;
    const before = a.rotation.z;
    a.rotation.z = THREE.MathUtils.damp(
      a.rotation.z,
      target.current,
      closing ? 26 : 5,
      dt,
    );
    // When the arm lands, give the whole board a small kick.
    if (before > 0.03 && a.rotation.z <= 0.03 && target.current === 0)
      punch.current = 1;
    punch.current = THREE.MathUtils.damp(punch.current, 0, 9, dt);
    b.scale.setScalar(1 - punch.current * 0.035);
    b.rotation.z = punch.current * -0.03;
  });

  const onClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    clap();
  };

  const ink = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#161514",
        roughness: 0.42,
        clearcoat: 0.7,
        clearcoatRoughness: 0.3,
      }),
    [],
  );
  useEffect(() => () => ink.dispose(), [ink]);

  return (
    <group
      ref={body}
      onClick={onClick}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      {/* slate */}
      <RoundedBox
        args={[W, BODY_H, D]}
        radius={0.05}
        smoothness={4}
        material={ink}
      />
      <mesh position={[0, -0.04, D / 2 + 0.002]}>
        <planeGeometry args={[W - 0.16, BODY_H - 0.16]} />
        <meshStandardMaterial map={textures.slate} roughness={0.9} />
      </mesh>

      {/* fixed stripe bar */}
      <group position={[0, BODY_H / 2 + BAR_H / 2 + 0.01, 0]}>
        <RoundedBox
          args={[W, BAR_H, D]}
          radius={0.04}
          smoothness={4}
          material={ink}
        />
        <mesh position={[0, 0, D / 2 + 0.002]}>
          <planeGeometry args={[W - 0.04, BAR_H - 0.04]} />
          <meshStandardMaterial map={textures.bar} roughness={0.55} />
        </mesh>
      </group>

      {/* hinged clapper arm, pivoting at the top-left corner */}
      <group position={[-W / 2, BODY_H / 2 + BAR_H + 0.03, 0]}>
        <group ref={arm} rotation={[0, 0, OPEN]}>
          <group position={[W / 2, BAR_H / 2, 0]}>
            <RoundedBox
              args={[W, BAR_H, D]}
              radius={0.04}
              smoothness={4}
              material={ink}
            />
            <mesh position={[0, 0, D / 2 + 0.002]}>
              <planeGeometry args={[W - 0.04, BAR_H - 0.04]} />
              <meshStandardMaterial map={textures.arm} roughness={0.55} />
            </mesh>
          </group>
        </group>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0.08, 0.02, 0]}>
          <cylinderGeometry args={[0.075, 0.075, D + 0.06, 24]} />
          <meshStandardMaterial
            color="#8c8780"
            metalness={0.8}
            roughness={0.3}
          />
        </mesh>
      </group>
    </group>
  );
}
