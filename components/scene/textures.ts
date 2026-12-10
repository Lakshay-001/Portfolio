import * as THREE from "three";
import { type Brand, brands, INSTAGRAM_GRADIENT } from "@/data/brands";

/** Resolve the hashed next/font family names so canvas text matches the page. */
function fontFamily(
  variable: "--font-archivo" | "--font-jetbrains",
  fallback: string,
) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(variable)
    .trim();
  return value || fallback;
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return { canvas, ctx };
}

type Ctx = CanvasRenderingContext2D & { fontStretch?: string };

/** Black/white diagonal clapper stripes. */
export function stripeTexture(reverse = false) {
  const { canvas, ctx } = makeCanvas(1024, 112);
  ctx.fillStyle = "#f2efe9";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#121110";
  const step = 128;
  const slant = reverse ? -70 : 70;
  for (let x = -step; x < canvas.width + step; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + step / 2, 0);
    ctx.lineTo(x + step / 2 + slant, canvas.height);
    ctx.lineTo(x + slant, canvas.height);
    ctx.closePath();
    ctx.fill();
  }
  return toTexture(canvas);
}

/** Chalk-on-slate face of the clapperboard. */
export function slateTexture() {
  const W = 1200;
  const H = 640;
  const { canvas, ctx: raw } = makeCanvas(W, H);
  const ctx = raw as Ctx;
  const display = fontFamily("--font-archivo", "Arial Narrow, sans-serif");
  const mono = fontFamily("--font-jetbrains", "monospace");

  ctx.fillStyle = "#181716";
  ctx.fillRect(0, 0, W, H);

  const chalk = "rgba(238, 234, 226, 0.92)";
  const faint = "rgba(238, 234, 226, 0.45)";
  ctx.strokeStyle = faint;
  ctx.lineWidth = 3;

  // grid
  const rows = [0, 220, 380, 520, H];
  rows.slice(1, -1).forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  });
  [400, 800].forEach((x) => {
    ctx.beginPath();
    ctx.moveTo(x, 220);
    ctx.lineTo(x, 380);
    ctx.stroke();
  });

  const label = (text: string, x: number, y: number) => {
    ctx.fillStyle = faint;
    ctx.font = `500 26px ${mono}`;
    ctx.fillText(text, x, y);
  };
  // Canvas can't reliably select the condensed width axis, so squeeze horizontally to fit instead.
  const value = (
    text: string,
    x: number,
    y: number,
    size: number,
    maxWidth = W - x - 36,
  ) => {
    ctx.fillStyle = chalk;
    ctx.font = `900 ${size}px ${display}`;
    const squeeze = Math.min(0.72, maxWidth / ctx.measureText(text).width);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(squeeze, 1);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  label("PROD.", 36, 52);
  value("LEGENDARIUM", 36, 196, 168);

  label("SCENE", 36, 262);
  value("01", 36, 360, 110, 330);
  label("TAKE", 436, 262);
  value("∞", 436, 360, 110, 330);
  label("ROLL", 836, 262);
  value("A", 836, 360, 110, 330);

  label("DIRECTOR / EDITOR", 36, 422);
  value("LAKSHAY", 36, 504, 80);

  label("EDIT", 36, 568);
  value("VIDEO + CODE", 36, 620, 52);
  label("FPS 25", 1040, 620);

  return toTexture(canvas);
}

export type Glyph = "rec" | "play" | "code" | "braces" | Brand;

/** Transparent glyph printed on a keycap's top face. */
export function glyphTexture(glyph: Glyph, color: string) {
  const S = 256;
  const { canvas, ctx: raw } = makeCanvas(S, S);
  const ctx = raw as Ctx;
  const mono = fontFamily("--font-jetbrains", "monospace");
  const display = fontFamily("--font-archivo", "Arial Narrow, sans-serif");
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (glyph === "play") {
    ctx.beginPath();
    ctx.moveTo(98, 76);
    ctx.lineTo(178, 128);
    ctx.lineTo(98, 180);
    ctx.closePath();
    ctx.fill();
  } else if (glyph === "rec") {
    ctx.beginPath();
    ctx.arc(S / 2, 108, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `900 46px ${display}`;
    ctx.fillText("REC", S / 2, 196);
  } else if (glyph in brands) {
    if (glyph === "instagram") {
      // The gradient covers the whole printed face, like the app icon.
      const g = ctx.createLinearGradient(0, S, S, 0);
      INSTAGRAM_GRADIENT.forEach(([at, c]) => g.addColorStop(at, c));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(0, 0, S, S, 46);
      ctx.fill();
      ctx.fillStyle = color;
    }
    const size = S * 0.7;
    ctx.translate((S - size) / 2, (S - size) / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fill(new Path2D(brands[glyph as Brand].path), "evenodd");
  } else {
    ctx.font = `500 ${glyph === "code" ? 92 : 104}px ${mono}`;
    ctx.fillText(glyph === "code" ? "</>" : "{ }", S / 2, S / 2 + 6);
  }

  return toTexture(canvas);
}

/** Squeezed condensed text, since canvas can't select the width axis. */
function squeezed(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  maxWidth: number,
  family: string,
) {
  ctx.font = `900 ${size}px ${family}`;
  const squeeze = Math.min(0.72, maxWidth / ctx.measureText(text).width);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(squeeze, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** Event crew pass, front (credentials) or back (logo side). 5:7 card. */
export function passTexture(side: "front" | "back") {
  const W = 600;
  const H = 840;
  const { canvas, ctx: raw } = makeCanvas(W, H);
  const ctx = raw as Ctx;
  const display = fontFamily("--font-archivo", "Arial Narrow, sans-serif");
  const mono = fontFamily("--font-jetbrains", "monospace");
  const year = String(new Date().getFullYear());
  ctx.textBaseline = "alphabetic";

  if (side === "back") {
    ctx.fillStyle = "#121110";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#f1eee8";
    ctx.save();
    ctx.translate(W / 2 + 70, H - 60);
    ctx.rotate(-Math.PI / 2);
    squeezed(ctx, "LEGENDARIUM", 0, 0, 230, H - 120, display);
    ctx.restore();
    ctx.font = `500 22px ${mono}`;
    ctx.fillStyle = "rgba(241,238,232,0.55)";
    ctx.fillText("IF FOUND, RETURN TO EDIT BAY", 40, 120);
    ctx.fillText(`SCENE 03 · ${year}`, 40, 154);
    ctx.fillStyle = "#d3362b";
    ctx.beginPath();
    ctx.arc(56, H - 60, 14, 0, Math.PI * 2);
    ctx.fill();
    return toTexture(canvas);
  }

  ctx.fillStyle = "#f4f1eb";
  ctx.fillRect(0, 0, W, H);

  // Red ALL ACCESS band.
  ctx.fillStyle = "#d3362b";
  ctx.fillRect(0, 96, W, 120);
  ctx.fillStyle = "#f4f1eb";
  squeezed(ctx, "ALL ACCESS", 40, 192, 104, W - 80, display);

  ctx.fillStyle = "#121110";
  ctx.font = `500 22px ${mono}`;
  ctx.fillText(`LEGENDARIUM · ${year}`, 40, 68);
  squeezed(ctx, "CREW", 36, 440, 250, W - 72, display);

  ctx.font = `500 22px ${mono}`;
  ctx.fillStyle = "#57534d";
  ctx.fillText("NAME", 40, 510);
  ctx.fillText("ROLE", 40, 620);
  ctx.fillStyle = "#121110";
  squeezed(ctx, "LAKSHAY", 40, 580, 76, W - 80, display);
  squeezed(ctx, "EDITOR / ENGINEER", 40, 680, 56, W - 80, display);

  // Barcode.
  let x = 40;
  let seed = 7;
  while (x < W - 40) {
    seed = (seed * 9301 + 49297) % 233280;
    const w = 2 + (seed % 5);
    ctx.fillRect(x, 730, w, 70);
    x += w + 3 + (seed % 4);
  }
  return toTexture(canvas);
}

/** Edit-bay monitor: viewer on top, a multi-track timeline below. */
export function timelineScreenTexture() {
  const W = 640;
  const H = 380;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#1b1a19";
  ctx.fillRect(0, 0, W, H);
  // viewer
  const grad = ctx.createLinearGradient(0, 0, W, 190);
  grad.addColorStop(0, "#c98a2b");
  grad.addColorStop(1, "#d3362b");
  ctx.fillStyle = grad;
  ctx.fillRect(150, 16, 340, 180);
  ctx.fillStyle = "rgba(18,17,16,0.35)";
  ctx.beginPath();
  ctx.arc(320, 106, 46, 0, Math.PI * 2);
  ctx.fill();
  // ruler
  ctx.fillStyle = "rgba(241,238,232,0.35)";
  for (let x = 16; x < W - 16; x += 16)
    ctx.fillRect(x, 214, 1, x % 64 === 0 ? 10 : 5);
  // tracks
  const colors = ["#d3362b", "#c98a2b", "#e7e2d9", "#8a847a"];
  let seed = 11;
  for (let t = 0; t < 4; t++) {
    let x = 16;
    const y = 234 + t * 34;
    while (x < W - 40) {
      seed = (seed * 9301 + 49297) % 233280;
      const w = 50 + (seed % 120);
      ctx.fillStyle = colors[(t + (seed % 3)) % colors.length];
      ctx.fillRect(x, y, Math.min(w, W - 16 - x), 24);
      x += w + 4 + (seed % 14);
    }
  }
  return toTexture(canvas);
}

/** Second monitor: syntax-highlighted code as coloured bars. */
export function codeScreenTexture() {
  const W = 512;
  const H = 340;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#161514";
  ctx.fillRect(0, 0, W, H);
  const colors = ["#c98a2b", "#d3362b", "#e7e2d9", "#8a847a", "#e7e2d9"];
  let seed = 5;
  for (let line = 0; line < 15; line++) {
    seed = (seed * 9301 + 49297) % 233280;
    const indent = [0, 1, 2, 2, 1][seed % 5] * 22;
    let x = 24 + indent;
    const y = 20 + line * 21;
    const words = 1 + (seed % 4);
    for (let w = 0; w < words; w++) {
      seed = (seed * 9301 + 49297) % 233280;
      const len = 24 + (seed % 70);
      ctx.fillStyle = colors[(line + w) % colors.length];
      ctx.fillRect(x, y, len, 9);
      x += len + 10;
    }
  }
  return toTexture(canvas);
}

/** Laptop screen at rest: the reel's title card, as the DOM screen shows it. 16:10. */
export function reelScreenTexture() {
  const W = 1024;
  const H = 640;
  const { canvas, ctx: raw } = makeCanvas(W, H);
  const ctx = raw as Ctx;
  const display = fontFamily("--font-archivo", "Arial Narrow, sans-serif");
  const mono = fontFamily("--font-jetbrains", "monospace");
  const texture = toTexture(canvas);

  const draw = () => {
    ctx.fillStyle = "#f1eee8";
    ctx.fillRect(0, 0, W, H);
    // Film stock running into the distance, top and bottom.
    ctx.fillStyle = "#121110";
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(W / 2 - 170, H * 0.47 + dir * H * 0.58);
      ctx.lineTo(W / 2 + 170, H * 0.47 + dir * H * 0.58);
      ctx.lineTo(W / 2 + 34, H * 0.47 + dir * 70);
      ctx.lineTo(W / 2 - 34, H * 0.47 + dir * 70);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#121110";
    ctx.font = `900 260px ${display}`;
    const text = "THE REEL";
    const squeeze = Math.min(0.72, (W * 0.74) / ctx.measureText(text).width);
    const width = ctx.measureText(text).width * squeeze;
    ctx.save();
    ctx.translate((W - width) / 2, H * 0.47 + 90);
    ctx.scale(squeeze, 1);
    ctx.fillText(text, 0, 0);
    ctx.restore();
    ctx.font = `500 20px ${mono}`;
    ctx.fillStyle = "#57534d";
    ctx.textAlign = "center";
    ctx.fillText("SCENE 02", W / 2, H * 0.47 - 120);
    ctx.textAlign = "left";
    texture.needsUpdate = true;
  };

  draw();
  return texture;
}

/** Lit ON AIR sign. */
export function onAirTexture() {
  const W = 512;
  const H = 192;
  const { canvas, ctx: raw } = makeCanvas(W, H);
  const ctx = raw as Ctx;
  const display = fontFamily("--font-archivo", "Arial Narrow, sans-serif");
  ctx.fillStyle = "#d3362b";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#fff4ea";
  ctx.font = `900 150px ${display}`;
  const squeeze = Math.min(0.8, (W * 0.8) / ctx.measureText("ON AIR").width);
  const width = ctx.measureText("ON AIR").width * squeeze;
  ctx.save();
  ctx.translate((W - width) / 2, H / 2 + 54);
  ctx.scale(squeeze, 1);
  ctx.fillText("ON AIR", 0, 0);
  ctx.restore();
  return toTexture(canvas);
}

/** Framed one-sheet on the back wall. 2:3. */
export function posterTexture() {
  const W = 400;
  const H = 600;
  const { canvas, ctx: raw } = makeCanvas(W, H);
  const ctx = raw as Ctx;
  const display = fontFamily("--font-archivo", "Arial Narrow, sans-serif");
  const mono = fontFamily("--font-jetbrains", "monospace");
  ctx.fillStyle = "#121110";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#c98a2b";
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.4, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d3362b";
  ctx.beginPath();
  ctx.arc(W / 2 + 40, H * 0.4 + 30, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f1eee8";
  squeezed(ctx, "LEGENDARIUM", 30, H - 110, 110, W - 60, display);
  ctx.font = `500 18px ${mono}`;
  ctx.fillStyle = "rgba(241,238,232,0.6)";
  ctx.fillText("A FILM BY LAKSHAY", 32, H - 60);
  ctx.fillText("IN EDIT BAYS NOW", 32, H - 34);
  return toTexture(canvas);
}
