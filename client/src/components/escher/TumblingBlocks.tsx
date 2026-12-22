// Tumbling blocks: Escher's plane of cubes, the tiling that reads as boxes
// seen from above or from below. It fills the hero behind the tribar. The
// pointer leaves a verdigris wake of cubes, a click sends a ring out across
// the plane, and now and then one cube lights by itself. It fades out toward
// the bottom on a Bayer dither, and holds still for reduced motion.
import { useEffect, useRef } from "react";
import { BAYER, resolver, still } from "./pixels";

const PX = 3;
const C = 8;
const ROW = C * 1.5;
const FPS = 15;

type Pt = [number, number];

// one cube's pixels, top vertex at the origin: [dx, dy, face]
const inside = (poly: Pt[], x: number, y: number) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const FACES: Pt[][] = [
  [[0, 0], [C, C / 2], [0, C], [-C, C / 2]],
  [[-C, C / 2], [0, C], [0, 2 * C], [-C, C * 1.5]],
  [[0, C], [C, C / 2], [C, C * 1.5], [0, 2 * C]],
];
const CUBE: [number, number, number][] = [];
for (let dy = 0; dy < 2 * C; dy++) {
  for (let dx = -C; dx < C; dx++) {
    const f = FACES.findIndex((poly) => inside(poly, dx + 0.5, dy + 0.5));
    if (f >= 0) CUBE.push([dx, dy, f]);
  }
}

type Rgb = number[];
const rgb = (c: string): Rgb => {
  const n = parseInt(c.replace("#", ""), 16);
  return [n >> 16, (n >> 8) & 0xff, n & 0xff];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const pack = ([r, g, b]: Rgb) => (255 << 24) | (b << 16) | (g << 8) | r;

// tones per light level, as [top, left, right]: stone at rest, then three
// steps of verdigris for the wake and the crest of a ring
const levels = (resolve: (c: string) => string) => {
  const [ink, stone, dark, mid, shadow] = ["--ink-2", "--dark", "--accent-dark", "--accent-mid", "--shadow"].map((v) => rgb(resolve(v)));
  return [mix(ink, stone, 0.1), mix(ink, dark, 0.35), dark, mid].map((top) => [top, mix(top, shadow, 0.25), mix(top, shadow, 0.42)].map(pack));
};

export function TumblingBlocks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;
    const frozen = still();
    const LEVELS = levels(resolver(canvas));

    let cols = 0;
    let rows = 0;
    let level: Float32Array = new Float32Array(0);
    let image: ImageData;
    let pixels: Uint32Array | undefined;
    let fade: Float32Array;
    const rings: { x: number; y: number; r: number }[] = [];
    let pointer: Pt | null = null;
    let tick = 0;

    const centre = (i: number, j: number): Pt => [i * 2 * C + (j % 2 ? C : 0), j * ROW - C / 2];

    const size = () => {
      const w = Math.ceil(host.clientWidth / PX);
      const h = Math.ceil(host.clientHeight / PX);
      if (!w || !h) return;
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w * PX}px`;
      canvas.style.height = `${h * PX}px`;
      cols = Math.ceil(w / (2 * C)) + 2;
      rows = Math.ceil(h / ROW) + 2;
      level = new Float32Array(cols * rows);
      image = ctx.createImageData(w, h);
      pixels = new Uint32Array(image.data.buffer);
      // the plane is whole at the top and thins out over the lower part
      fade = new Float32Array(h);
      for (let y = 0; y < h; y++) fade[y] = Math.min(1, Math.max(0, (h - y) / (h * 0.45)));
    };

    const draw = () => {
      if (!pixels) return;
      const w = canvas.width;
      const h = canvas.height;
      pixels.fill(0);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const [ox, oy] = centre(i - 1, j);
          const tones = LEVELS[Math.round(level[j * cols + i])];
          for (const [dx, dy, f] of CUBE) {
            const x = ox + dx;
            const y = oy + dy;
            if (x < 0 || y < 0 || x >= w || y >= h) continue;
            if (BAYER[(y & 3) * 4 + (x & 3)] > fade[y]) continue;
            pixels[y * w + x] = tones[f];
          }
        }
      }
      ctx.putImageData(image, 0, 0);
    };

    const light = (cx: number, cy: number, reach: number, to: number, band = Infinity) => {
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const [ox, oy] = centre(i - 1, j);
          const d = Math.hypot((ox - cx) / (2 * C), (oy + C - cy) / (2 * C));
          if (d <= reach && reach - d < band) level[j * cols + i] = Math.max(level[j * cols + i], d < reach - 1 ? to : to - 1);
        }
      }
    };

    const step = () => {
      tick += 1;
      for (let k = 0; k < level.length; k++) level[k] = Math.max(0, level[k] - (level[k] > 2 ? 1 : 0.5));
      if (pointer) light(pointer[0], pointer[1], 1.6, 2);
      for (const ring of rings) {
        ring.r += 0.9;
        light(ring.x, ring.y, ring.r, 3, 1);
      }
      while (rings.length && rings[0].r > cols + rows) rings.shift();
      if (tick % 9 === 0) level[Math.floor(Math.random() * level.length)] = 2;
      draw();
    };

    const at = (e: PointerEvent): Pt => {
      const box = canvas.getBoundingClientRect();
      return [(e.clientX - box.left) / PX, (e.clientY - box.top) / PX];
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") pointer = at(e);
    };
    const onLeave = () => (pointer = null);
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("a, button")) return;
      const [x, y] = at(e);
      rings.push({ x, y, r: 0 });
    };

    size();
    draw();
    if (frozen) {
      const ro = new ResizeObserver(() => { size(); draw(); });
      ro.observe(host);
      return () => ro.disconnect();
    }

    let timer: number | undefined;
    const io = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      timer = entry.isIntersecting ? window.setInterval(step, 1000 / FPS) : undefined;
    });
    io.observe(host);
    const ro = new ResizeObserver(() => { size(); draw(); });
    ro.observe(host);
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown);
    return () => {
      window.clearInterval(timer);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return <canvas ref={ref} className="esc-blocks" aria-hidden="true" />;
}
