"use client";

import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import {
  Canvas,
  type ThreeElements,
  useFrame,
  useThree,
} from "@react-three/fiber";
import { gsap } from "gsap";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { bay, dollyProgress } from "@/lib/bay";
import { KeycapBody } from "./Keycap";
import {
  codeScreenTexture,
  onAirTexture,
  posterTexture,
  reelScreenTexture,
  timelineScreenTexture,
} from "./textures";

/*
  The edit bay: an isometric cut-away room in the site palette, sitting behind About.
  Pieces drop into place as About scrolls in. When the reel scrolls in, the camera flies
  into the laptop on the desk while the reel's DOM stage is projected onto its screen
  (a CSS homography), so the corridor is literally playing on that laptop until it fills
  the viewport and the hand-off becomes the identity transform.
*/

const PAPER = "#f1eee8";
const WHITE = "#f6f3ee";
const INK = "#121110";
const REC = "#d3362b";
const OCHRE = "#c98a2b";
const METAL = "#cfc9bf";

// Laptop screen, world units, 16:10.
const SCREEN_W = 1.0;
const SCREEN_H = 0.625;

const START = new THREE.Vector3(10.6, 8.1, 12.4);
const TARGET0 = new THREE.Vector3(0, 0.75, 0);
const WORLD_UP = new THREE.Vector3(0, 1, 0);

type Num = { current: number };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Quad-to-quad projective map as a CSS matrix3d (transform-origin 0 0). */
function homography(src: number[][], dst: number[][]) {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  // Gauss-Jordan elimination with partial pivoting on the 8×9 augmented matrix.
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++)
      if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    const pivot = A[c][c] || 1e-12;
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = A[r][c] / pivot;
      if (f !== 0) for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k];
    }
  }
  const h = A.map((row, i) => row[8] / (row[i] || 1e-12));
  const f = (n: number) => n.toFixed(8);
  return `matrix3d(${f(h[0])},${f(h[3])},0,${f(h[6])},${f(h[1])},${f(h[4])},0,${f(h[7])},0,0,1,0,${f(h[2])},${f(h[5])},0,1)`;
}

/** Hand the reel's screen back to its normal full-viewport layout. */
function releaseScreen(screen: HTMLElement) {
  screen.style.transform = "none";
  screen.style.opacity = "1";
  screen.style.visibility = "";
  screen.style.left = "";
  screen.style.top = "";
  screen.style.width = "";
  screen.style.height = "";
}

/** Drops its children in from above once the shared progress passes its slot. */
function Drop({
  order,
  progressRef,
  children,
  ...props
}: {
  order: number;
  progressRef: Num;
  children: React.ReactNode;
} & ThreeElements["group"]) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const t = easeOut(clamp((progressRef.current - order * 0.04) / 0.32));
    g.position.y = (1 - t) * 3.2;
    g.scale.setScalar(0.001 + t * 0.999);
    g.visible = t > 0.01;
  });
  return (
    <group {...props}>
      <group ref={group}>{children}</group>
    </group>
  );
}

function Box({
  size,
  color,
  radius = 0.04,
  roughness = 0.6,
  metalness = 0,
  ...props
}: {
  size: [number, number, number];
  color: string;
  radius?: number;
  roughness?: number;
  metalness?: number;
} & ThreeElements["group"]) {
  return (
    <group {...props}>
      <RoundedBox args={size} radius={radius} smoothness={3}>
        <meshStandardMaterial
          color={color}
          roughness={roughness}
          metalness={metalness}
        />
      </RoundedBox>
    </group>
  );
}

function Monitor({
  width,
  height,
  texture,
  playhead = false,
  scroll = false,
  ...props
}: {
  width: number;
  height: number;
  texture: THREE.Texture;
  playhead?: boolean;
  scroll?: boolean;
} & ThreeElements["group"]) {
  const head = useRef<THREE.Mesh>(null);
  const screen = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (head.current)
      head.current.position.x = (((t * 0.12) % 1) - 0.5) * width * 0.92;
    const map = screen.current?.map;
    if (scroll && map) map.offset.y = (t * 0.04) % 1;
  });
  return (
    <group {...props}>
      <Box size={[width, height, 0.08]} color={INK} radius={0.035} />
      <mesh position={[0, 0, 0.042]}>
        <planeGeometry args={[width - 0.08, height - 0.08]} />
        <meshBasicMaterial ref={screen} map={texture} toneMapped={false} />
      </mesh>
      {playhead ? (
        <mesh ref={head} position={[0, -height * 0.18, 0.045]}>
          <planeGeometry args={[0.012, height * 0.5]} />
          <meshBasicMaterial color={REC} toneMapped={false} />
        </mesh>
      ) : null}
      <Box
        size={[0.09, 0.5, 0.09]}
        color={METAL}
        metalness={0.4}
        position={[0, -height / 2 - 0.2, -0.05]}
      />
      <Box
        size={[0.5, 0.04, 0.3]}
        color={METAL}
        metalness={0.4}
        position={[0, -height / 2 - 0.44, 0]}
      />
    </group>
  );
}

function Laptop({
  screenRef,
  texture,
  ...props
}: {
  screenRef: React.RefObject<THREE.Mesh | null>;
  texture: THREE.Texture;
} & ThreeElements["group"]) {
  return (
    <group {...props}>
      {/* Deck */}
      <Box
        size={[1.14, 0.045, 0.78]}
        color={METAL}
        radius={0.02}
        roughness={0.35}
        metalness={0.45}
        position={[0, 0.0225, 0]}
      />
      <mesh position={[0, 0.0455, -0.07]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.98, 0.36]} />
        <meshStandardMaterial color="#2a2724" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.0455, 0.24]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.36, 0.2]} />
        <meshStandardMaterial color="#bdb6ab" roughness={0.4} metalness={0.3} />
      </mesh>
      {/* Lid, hinged at the back edge and leaning back */}
      <group position={[0, 0.045, -0.385]} rotation={[-0.26, 0, 0]}>
        <Box
          size={[1.14, 0.74, 0.03]}
          color={METAL}
          radius={0.02}
          roughness={0.35}
          metalness={0.45}
          position={[0, 0.37, 0]}
        />
        <mesh position={[0, 0.37, 0.0158]}>
          <planeGeometry args={[1.1, 0.7]} />
          <meshStandardMaterial color={INK} roughness={0.3} />
        </mesh>
        <mesh ref={screenRef} position={[0, 0.385, 0.017]}>
          <planeGeometry args={[SCREEN_W, SCREEN_H]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Lamp(props: ThreeElements["group"]) {
  return (
    <group {...props}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.18, 0.2, 0.06, 28]} />
        <meshStandardMaterial color={INK} roughness={0.4} />
      </mesh>
      <mesh position={[0.08, 0.45, 0]} rotation={[0, 0, -0.35]}>
        <cylinderGeometry args={[0.022, 0.022, 0.9, 10]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <group position={[0.3, 0.86, 0.05]} rotation={[0.2, 0, -2.1]}>
        <mesh>
          <coneGeometry args={[0.2, 0.3, 28, 1, true]} />
          <meshStandardMaterial
            color={OCHRE}
            side={THREE.DoubleSide}
            roughness={0.5}
          />
        </mesh>
        <mesh position={[0, -0.06, 0]}>
          <sphereGeometry args={[0.07, 16, 12]} />
          <meshBasicMaterial color="#fff1d6" toneMapped={false} />
        </mesh>
      </group>
      <pointLight
        position={[0.45, 0.7, 0.1]}
        color="#ffb768"
        intensity={3.2}
        distance={4.5}
        decay={2}
      />
    </group>
  );
}

function Room({
  progressRef,
  rigRef,
  screenRef,
}: {
  progressRef: Num;
  rigRef: React.RefObject<THREE.Group | null>;
  screenRef: React.RefObject<THREE.Mesh | null>;
}) {
  const width = useThree((s) => s.size.width);
  const scale = width < 560 ? 0.74 : 1;
  const camLight = useRef<THREE.MeshBasicMaterial>(null);
  const tex = useMemo(() => {
    const code = codeScreenTexture();
    code.wrapT = THREE.RepeatWrapping;
    return {
      timeline: timelineScreenTexture(),
      code,
      reel: reelScreenTexture(),
      onAir: onAirTexture(),
      poster: posterTexture(),
    };
  }, []);
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);

  // Everything solid casts and catches shadows; screens and bulbs stay unlit.
  useEffect(() => {
    rigRef.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && !(mesh.material instanceof THREE.MeshBasicMaterial)) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }, [rigRef]);

  useFrame((state) => {
    if (camLight.current)
      camLight.current.opacity =
        Math.sin(state.clock.elapsedTime * 4) > 0 ? 1 : 0.15;
  });

  return (
    <group ref={rigRef} scale={scale} position={[0, -1.3, 0]}>
      {/* Shell: floor slab and two cut-away walls */}
      <Drop order={0} progressRef={progressRef}>
        <Box
          size={[7, 0.3, 5.4]}
          color="#e2dacb"
          radius={0.05}
          position={[0, -0.15, 0.2]}
        />
        <Box
          size={[7, 4.7, 0.16]}
          color="#ece6db"
          radius={0.04}
          position={[0, 2.35, -2.42]}
        />
        <Box
          size={[0.16, 4.7, 5.4]}
          color="#e4ddd0"
          radius={0.04}
          position={[-3.42, 2.35, 0.2]}
        />
        <Box
          size={[6.8, 0.14, 0.05]}
          color="#d6cdbd"
          position={[0.1, 0.07, -2.32]}
        />
      </Drop>

      {/* Rug */}
      <Drop order={1} progressRef={progressRef}>
        <Box
          size={[5.4, 0.04, 3.9]}
          color={OCHRE}
          radius={0.02}
          position={[0.2, 0.02, 0.45]}
        />
        <Box
          size={[4.5, 0.05, 3.1]}
          color="#e0b46a"
          radius={0.02}
          position={[0.2, 0.03, 0.45]}
        />
        <Box
          size={[3.5, 0.06, 2.2]}
          color="#efe5d2"
          radius={0.02}
          position={[0.2, 0.04, 0.45]}
        />
      </Drop>

      {/* Desk */}
      <Drop order={2} progressRef={progressRef} position={[0, 0, -0.85]}>
        <Box size={[4.3, 0.14, 1.5]} color={WHITE} position={[0, 1.5, 0]} />
        {[
          [-2.0, -0.6],
          [2.0, -0.6],
          [-2.0, 0.6],
          [2.0, 0.6],
        ].map(([x, z]) => (
          <Box
            key={`${x}${z}`}
            size={[0.1, 1.45, 0.1]}
            color={METAL}
            metalness={0.4}
            position={[x, 0.75, z]}
          />
        ))}
      </Drop>

      {/* Monitors */}
      <Drop
        order={3}
        progressRef={progressRef}
        position={[-0.95, 2.62, -1.3]}
        rotation={[0, 0.14, 0]}
      >
        <Monitor width={1.9} height={1.12} texture={tex.timeline} playhead />
      </Drop>
      <Drop
        order={4}
        progressRef={progressRef}
        position={[1.2, 2.5, -1.25]}
        rotation={[0, -0.2, 0]}
      >
        <Monitor width={1.4} height={0.92} texture={tex.code} scroll />
      </Drop>

      {/* The laptop: where the camera goes */}
      <Drop
        order={5}
        progressRef={progressRef}
        position={[0.2, 1.57, -0.55]}
        rotation={[0, -0.1, 0]}
      >
        <Laptop screenRef={screenRef} texture={tex.reel} />
      </Drop>

      {/* Desk props */}
      <Drop order={6} progressRef={progressRef}>
        <Lamp position={[-1.75, 1.57, -1.2]} />
        <mesh position={[-1.05, 1.7, -0.4]}>
          <cylinderGeometry args={[0.12, 0.11, 0.26, 24]} />
          <meshStandardMaterial color={REC} roughness={0.4} />
        </mesh>
        <Box
          size={[0.15, 0.06, 0.23]}
          color="#e7e2d9"
          position={[1.05, 1.6, -0.35]}
          radius={0.03}
        />
        <group
          position={[1.6, 1.76, -0.5]}
          rotation={[-1.1, 0, 0.3]}
          scale={0.3}
        >
          <KeycapBody color={REC} glyph="rec" glyphColor="#f6f1ea" />
        </group>
        <Box
          size={[0.34, 0.52, 0.32]}
          color={INK}
          radius={0.04}
          position={[1.95, 1.83, -1.35]}
        />
        <mesh position={[1.95, 1.9, -1.18]}>
          <circleGeometry args={[0.1, 24]} />
          <meshStandardMaterial color="#2f2b27" roughness={0.3} />
        </mesh>
      </Drop>

      {/* Chair, pulled aside so the camera can get to the laptop */}
      <Drop
        order={7}
        progressRef={progressRef}
        position={[-1.35, 0, 0.8]}
        rotation={[0, 0.6, 0]}
      >
        <Box
          size={[0.95, 0.12, 0.9]}
          color={INK}
          position={[0, 0.98, 0]}
          radius={0.05}
        />
        <Box
          size={[0.95, 1.0, 0.1]}
          color={INK}
          position={[0, 1.55, 0.42]}
          rotation={[-0.12, 0, 0]}
          radius={0.05}
        />
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.75, 12]} />
          <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.05, 32]} />
          <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.3} />
        </mesh>
      </Drop>

      {/* Camera on tripod */}
      <Drop
        order={8}
        progressRef={progressRef}
        position={[2.65, 0, 0.9]}
        rotation={[0, -0.7, 0]}
      >
        {[0, 2.1, 4.2].map((a) => (
          <mesh
            key={a}
            position={[Math.sin(a) * 0.22, 0.75, Math.cos(a) * 0.22]}
            rotation={[Math.cos(a) * 0.28, 0, -Math.sin(a) * 0.28]}
          >
            <cylinderGeometry args={[0.022, 0.022, 1.5, 8]} />
            <meshStandardMaterial color={INK} />
          </mesh>
        ))}
        <Box
          size={[0.55, 0.36, 0.3]}
          color={INK}
          position={[0, 1.66, 0]}
          radius={0.05}
        />
        <mesh position={[0, 1.66, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 0.25, 24]} />
          <meshStandardMaterial color="#2a2724" roughness={0.3} />
        </mesh>
        <mesh position={[0.18, 1.88, 0]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshBasicMaterial
            ref={camLight}
            color={REC}
            toneMapped={false}
            transparent
          />
        </mesh>
      </Drop>

      {/* Back wall: shelf, ON AIR sign, pinboard */}
      <Drop order={9} progressRef={progressRef}>
        <group position={[-1.9, 3.55, -2.12]}>
          <Box size={[1.5, 0.07, 0.42]} color={WHITE} />
          <Box
            size={[0.16, 0.5, 0.32]}
            color={INK}
            position={[-0.5, 0.29, 0]}
            radius={0.02}
          />
          <Box
            size={[0.14, 0.44, 0.32]}
            color={OCHRE}
            position={[-0.33, 0.26, 0]}
            radius={0.02}
          />
          <Box
            size={[0.13, 0.4, 0.32]}
            color={REC}
            position={[-0.18, 0.24, 0]}
            radius={0.02}
            rotation={[0, 0, -0.18]}
          />
          <mesh position={[0.42, 0.17, 0]}>
            <cylinderGeometry args={[0.13, 0.1, 0.26, 20]} />
            <meshStandardMaterial color="#e7e2d9" />
          </mesh>
          <mesh position={[0.42, 0.42, 0]}>
            <sphereGeometry args={[0.2, 20, 16]} />
            <meshStandardMaterial color="#6f7d4e" roughness={0.8} />
          </mesh>
        </group>
        <group position={[0.05, 4.15, -2.3]}>
          <Box size={[1.2, 0.46, 0.1]} color={INK} radius={0.04} />
          <mesh position={[0, 0, 0.052]}>
            <planeGeometry args={[1.08, 0.36]} />
            <meshBasicMaterial map={tex.onAir} toneMapped={false} />
          </mesh>
          <pointLight
            position={[0, -0.2, 0.5]}
            color={REC}
            intensity={1.6}
            distance={3}
            decay={2}
          />
        </group>
        <group position={[1.95, 3.55, -2.31]}>
          <Box size={[1.7, 1.15, 0.07]} color="#e7e2d9" />
          <Box
            size={[1.56, 1.01, 0.06]}
            color="#b48a5a"
            position={[0, 0, 0.02]}
            radius={0.02}
          />
          {(
            [
              [-0.42, 0.16, 0.12, WHITE],
              [0.05, -0.12, -0.08, "#f3d9a4"],
              [0.47, 0.18, 0.06, WHITE],
            ] as [number, number, number, string][]
          ).map(([x, y, r, c]) => (
            <group key={x} position={[x, y, 0.06]} rotation={[0, 0, r]}>
              <mesh>
                <planeGeometry args={[0.4, 0.4]} />
                <meshStandardMaterial color={c} />
              </mesh>
              <mesh position={[0, 0.15, 0.03]}>
                <sphereGeometry args={[0.035, 12, 12]} />
                <meshStandardMaterial color={REC} />
              </mesh>
            </group>
          ))}
        </group>
      </Drop>

      {/* Left wall: film one-sheet; corner plant */}
      <Drop order={10} progressRef={progressRef}>
        <group position={[-3.31, 2.75, 0.2]} rotation={[0, Math.PI / 2, 0]}>
          <Box size={[1.15, 1.65, 0.06]} color={INK} radius={0.02} />
          <mesh position={[0, 0, 0.032]}>
            <planeGeometry args={[1.02, 1.52]} />
            <meshBasicMaterial map={tex.poster} toneMapped={false} />
          </mesh>
        </group>
        <group position={[-2.85, 0, -1.85]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.28, 0.22, 0.6, 24]} />
            <meshStandardMaterial color={INK} roughness={0.5} />
          </mesh>
          {(
            [
              [0, 0.95, 0, 0.36],
              [0.12, 1.4, 0.05, 0.3],
              [-0.08, 1.75, -0.04, 0.24],
            ] as [number, number, number, number][]
          ).map(([x, y, z, r]) => (
            <mesh key={y} position={[x, y, z]}>
              <icosahedronGeometry args={[r, 1]} />
              <meshStandardMaterial
                color="#6f7d4e"
                roughness={0.85}
                flatShading
              />
            </mesh>
          ))}
        </group>
      </Drop>
    </group>
  );
}

/**
 * Drives the scene from scroll, after Lenis has moved (gsap.ticker), so the 3D laptop and the
 * DOM screen mapped onto it never drift a frame apart.
 */
function Director({
  wrapper,
  holderRef,
  rigRef,
  screenRef,
  progressRef,
  lite,
}: {
  wrapper: HTMLElement;
  lite: boolean;
  holderRef: React.RefObject<HTMLDivElement | null>;
  rigRef: React.RefObject<THREE.Group | null>;
  screenRef: React.RefObject<THREE.Mesh | null>;
  progressRef: Num;
}) {
  const advance = useThree((s) => s.advance);
  const dollyRef = useRef(0);
  // Dolly progress at which the reel fully covers the room (lite: the cross-fade's end).
  const coverRef = useRef(1);
  const v = useMemo(
    () => ({
      corners: [0, 1, 2, 3].map(() => new THREE.Vector3()),
      center: new THREE.Vector3(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      n: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      eye: new THREE.Vector3(),
      target: new THREE.Vector3(),
      upv: new THREE.Vector3(),
      p: new THREE.Vector3(),
      m: new THREE.Matrix4(),
    }),
    [],
  );

  useEffect(() => {
    let inView = false;
    let done = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(wrapper);
    bay.live = true;
    bay.present = true;

    // Lite draws only when scroll moved something: an idle phone renders nothing.
    let drawn = "";
    const redraw = () => {
      drawn = "";
      coverRef.current = 1;
    };
    window.addEventListener("resize", redraw);
    // Textures and fonts settle just after mount; repaint once they have.
    const settle = window.setTimeout(redraw, 600);

    const tick = () => {
      if (!inView) return;
      const vh = window.innerHeight;
      progressRef.current = clamp(
        (vh - wrapper.getBoundingClientRect().top) / (vh * 0.95),
      );
      const reel = wrapper.querySelector<HTMLElement>("#reel");
      const t = reel ? dollyProgress(reel.getBoundingClientRect().top, vh) : 0;
      dollyRef.current = t;
      const nowDone = t >= coverRef.current;
      if (nowDone !== done) {
        done = nowDone;
        bay.live = !done;
        if (holderRef.current)
          holderRef.current.style.visibility = done ? "hidden" : "visible";
        const screen = wrapper.querySelector<HTMLElement>("[data-bay-screen]");
        if (screen && done) releaseScreen(screen);
      }
      if (done) return;
      if (lite) {
        const key = `${progressRef.current.toFixed(4)}|${t.toFixed(4)}`;
        if (key === drawn) return;
        drawn = key;
      }
      advance(performance.now());
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", redraw);
      window.clearTimeout(settle);
      observer.disconnect();
      bay.live = false;
      bay.present = false;
      const screen = wrapper.querySelector<HTMLElement>("[data-bay-screen]");
      if (screen) releaseScreen(screen);
    };
  }, [wrapper, holderRef, progressRef, advance, lite]);

  useFrame((state, dt) => {
    const rig = rigRef.current;
    const screenMesh = screenRef.current;
    const cam = state.camera as THREE.PerspectiveCamera;
    if (!rig || !screenMesh) return;
    const t = dollyRef.current;
    const k = easeInOut(t);
    const free = lite ? 0 : 1 - k;
    rig.rotation.y = THREE.MathUtils.damp(
      rig.rotation.y,
      state.pointer.x * 0.14 * free,
      3,
      dt,
    );
    rig.rotation.x = THREE.MathUtils.damp(
      rig.rotation.x,
      -state.pointer.y * 0.04 * free,
      3,
      dt,
    );
    rig.updateMatrixWorld(true);

    // Laptop screen in world space: tl, tr, br, bl.
    const [tl, tr, br, bl] = v.corners;
    tl.set(-SCREEN_W / 2, SCREEN_H / 2, 0);
    tr.set(SCREEN_W / 2, SCREEN_H / 2, 0);
    br.set(SCREEN_W / 2, -SCREEN_H / 2, 0);
    bl.set(-SCREEN_W / 2, -SCREEN_H / 2, 0);
    v.corners.forEach((c) => screenMesh.localToWorld(c));
    v.center.copy(tl).add(tr).add(br).add(bl).multiplyScalar(0.25);
    v.right.subVectors(tr, tl);
    v.up.subVectors(tl, bl);
    const sw = v.right.length();
    const sh = v.up.length();
    v.right.normalize();
    v.up.normalize();
    v.n.crossVectors(v.right, v.up).normalize();

    // End pose: square on to the screen, close enough that it covers the viewport.
    const W = state.size.width;
    const H = state.size.height;
    const tanH = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const d = Math.min(sh / 2, sw / (2 * (W / H))) / tanH;

    // Swing the direction, shrink the distance geometrically (an even-feeling zoom).
    v.dir.subVectors(START, v.center);
    const len0 = v.dir.length();
    v.dir.divideScalar(len0).lerp(v.n, k).normalize();
    v.eye.copy(v.center).addScaledVector(v.dir, len0 ** (1 - k) * d ** k);
    v.target.lerpVectors(TARGET0, v.center, k);
    v.upv.lerpVectors(WORLD_UP, v.up, k).normalize();
    v.m.lookAt(v.eye, v.target, v.upv);
    cam.position.copy(v.eye);
    cam.quaternion.setFromRotationMatrix(v.m);

    // While About is on screen the room sits beside the panels; it centres as the zoom starts.
    const shift = 1 - smooth(clamp(t / 0.5));
    if (W < 768) cam.setViewOffset(W, H, 0, H * 0.1 * shift, W, H);
    else cam.setViewOffset(W, H, -W * 0.21 * shift, 0, W, H);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    const screenEl = wrapper.querySelector<HTMLElement>("[data-bay-screen]");

    // Lite: the laptop shows its own title texture, and the reel cross-fades in once that
    // screen fills the view. Touch scrolling runs ahead of scripts, so a projected DOM layer
    // would slide off the laptop (and re-rasterise) on every frame.
    if (lite) {
      if (!screenEl) return;
      const left = v.p.copy(tl).project(cam).x;
      const right = v.p.copy(tr).project(cam).x;
      const shown = Math.max(
        clamp(((right - left) / 2 - 0.9) / 0.5),
        clamp((t - 0.85) / 0.13),
      );
      // Before ~0.53 the reel's stage has not reached its pinned position yet.
      const o = t > 0.55 ? shown : 0;
      if (o >= 1) coverRef.current = Math.min(coverRef.current, t);
      screenEl.style.opacity = o.toFixed(3);
      screenEl.style.visibility = o > 0 ? "visible" : "hidden";
      return;
    }

    // Project the reel's DOM stage onto the screen.
    const stageEl = screenEl?.parentElement;
    if (!screenEl || !stageEl) return;
    const stage = stageEl.getBoundingClientRect();
    const canvas = state.gl.domElement.getBoundingClientRect();
    // The screen's rect at the end pose, in stage px. It covers the viewport; the DOM screen is
    // stretched to exactly this rect so the whole laptop screen shows the reel at any aspect.
    const px = H / (2 * d * tanH);
    const Sw = sw * px;
    const Sh = sh * px;
    const sx = (W - Sw) / 2;
    const sy = (H - Sh) / 2;
    screenEl.style.left = `${sx}px`;
    screenEl.style.top = `${sy}px`;
    screenEl.style.width = `${Sw}px`;
    screenEl.style.height = `${Sh}px`;
    const ox = canvas.left - stage.left - sx;
    const oy = canvas.top - stage.top - sy;
    const dst = v.corners.map((c) => {
      v.p.copy(c).project(cam);
      return [((v.p.x + 1) / 2) * W + ox, ((1 - v.p.y) / 2) * H + oy];
    });
    const src = [
      [0, 0],
      [Sw, 0],
      [Sw, Sh],
      [0, Sh],
    ];
    screenEl.style.transformOrigin = "0 0";
    screenEl.style.transform = homography(src, dst);
    screenEl.style.opacity = clamp(t / 0.12).toFixed(3);
  });

  return null;
}

export default function StudioRoom({
  wrapper,
  lite,
}: {
  wrapper: HTMLElement;
  lite: boolean;
}) {
  const holderRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<THREE.Group>(null);
  const screenRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  return (
    <div ref={holderRef} className="size-full">
      <Canvas
        className="!pointer-events-none"
        frameloop="never"
        shadows={!lite}
        dpr={[1, lite ? 1.25 : 1.75]}
        camera={{ position: START.toArray(), fov: 26, near: 0.05, far: 80 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        eventSource={wrapper}
        eventPrefix="client"
      >
        <Director
          wrapper={wrapper}
          holderRef={holderRef}
          rigRef={rigRef}
          screenRef={screenRef}
          progressRef={progressRef}
          lite={lite}
        />
        <ambientLight intensity={0.5} color={PAPER} />
        <directionalLight
          position={[6, 10, 7]}
          intensity={1.7}
          color="#fff3e2"
          castShadow={!lite}
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
        />
        <Environment resolution={256} frames={1}>
          <Lightformer
            intensity={2}
            position={[0, 8, 0]}
            rotation-x={Math.PI / 2}
            scale={[14, 14, 1]}
          />
          <Lightformer
            intensity={1}
            position={[-8, 3, 4]}
            rotation-y={Math.PI / 2}
            scale={[6, 8, 1]}
          />
          <Lightformer
            intensity={0.6}
            color="#ffd9a8"
            position={[8, 2, -4]}
            rotation-y={-Math.PI / 2}
            scale={[6, 6, 1]}
          />
        </Environment>
        <Room progressRef={progressRef} rigRef={rigRef} screenRef={screenRef} />
      </Canvas>
    </div>
  );
}
