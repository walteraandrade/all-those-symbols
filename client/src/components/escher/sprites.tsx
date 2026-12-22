// Escher design system: pixel sprites rendered to canvas at 1px per cell and
// upscaled with nearest-neighbor. Canvas avoids the hairline seams box-shadow
// sprites show at fractional zoom. Shapes come from ./geometry.
import { useEffect, useRef, useState } from "react";
import { makeNecker, makePenrose, makeWheel, standUp, type PixelMap } from "./geometry";
import { constructionFrames, WALKER_MAP } from "./constructions";

type Palette = Record<string, string>;

// palette entries starting with "--" resolve against the page's CSS vars,
// so sprites follow the active theme
const resolver = (el: Element) => {
  const styles = getComputedStyle(el);
  return (c: string) => (c.startsWith("--") ? styles.getPropertyValue(c).trim() || "#f0f" : c);
};

type Dot = [number, number, string];

// `dots` are loose pixels (spray, drops) laid over the map
const paint = (canvas: HTMLCanvasElement, map: PixelMap, palette: Palette, color?: (x: number, y: number, ch: string) => string | undefined, dots: Dot[] = []) => {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const resolve = resolver(canvas);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  map.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const c = color?.(x, y, ch) ?? palette[ch];
      if (c) {
        ctx.fillStyle = resolve(c);
        ctx.fillRect(x, y, 1, 1);
      }
    });
  });
  for (const [x, y, c] of dots) {
    ctx.fillStyle = resolve(c);
    ctx.fillRect(x, y, 1, 1);
  }
};

const still = () => typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// a fixed pseudo-random number in [0, 1) for each seed, so spray is
// different drop to drop but the same on every visit
const hash = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const size = (map: PixelMap) => ({ cols: Math.max(...map.map((r) => r.length)), rows: map.length });

const canvasStyle = (cols: number, scale: number, style?: React.CSSProperties): React.CSSProperties => ({
  width: cols * scale,
  maxWidth: "100%",
  height: "auto",
  imageRendering: "pixelated",
  ...style,
});

type SpriteProps = {
  map: PixelMap;
  palette: Palette;
  scale?: number;
  style?: React.CSSProperties;
  className?: string;
};

export function Sprite({ map, palette, scale = 4, style, className }: SpriteProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { cols, rows } = size(map);

  useEffect(() => {
    if (ref.current) paint(ref.current, map, palette);
  }, [map, palette]);

  return <canvas ref={ref} width={cols} height={rows} className={className} role="presentation" style={canvasStyle(cols, scale, style)} />;
}

// Runs `tick` at `fps` while the canvas is on screen and the reader allows
// motion; otherwise holds frame 0. Steps, never tweens: it stays pixel art.
function useFrames(ref: React.RefObject<HTMLElement | null>, fps: number) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || still()) return;
    let timer: number | undefined;
    const start = () => {
      if (timer === undefined) timer = window.setInterval(() => setFrame((f) => f + 1), 1000 / fps);
    };
    const stop = () => {
      window.clearInterval(timer);
      timer = undefined;
    };
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
    };
  }, [ref, fps]);
  return frame;
}

// --- the cast --------------------------------------------------------------

// The mark: a small tribar stood on its base. Used for the brand, the favicon
// and every "shipped with a team" construction.
export const MARK = standUp(makePenrose(6, 1, 3, false).map);
// A small Necker cube for "built on my own" constructions.
export const CUBE = makeNecker(14, 6, 0);

export const POLY_PAL: Palette = { T: "--bone", L: "--mid", R: "--dark", A: "--bone", M: "--line", F: "--ink-2", H: "--ink-2", D: "--shadow", X: "--accent", Y: "--accent-mid", Z: "--accent-dark" };
export const POLY_PAL_ACCENT: Palette = { T: "--accent", L: "--accent-mid", R: "--accent-dark", A: "--accent", M: "--accent-mid", F: "--ink-2", H: "--ink-2" };

// shadow cells on the rim get dithered, so the shadow fades instead of ending
const rimOf = (map: PixelMap, reach: number[][]) =>
  map.map((row, y) => [...row].map((ch, x) => ch === "D" && reach.some(([dx, dy]) => (map[y + dy]?.[x + dx] ?? ".") === ".")));
const ditherRim = (rim: boolean[][]) => (x: number, y: number, ch: string) => (ch === "D" && (x + y) % 2 && rim[y][x] ? "" : undefined);

// The waterfall: the isometric tribar with water falling down its wall and
// running back up along the tops, forever, but only from the right angle.
// Move the pointer across it and it swings about its vertical axis: the
// joint comes apart, the groove drains out of the open end, and when it
// swings back the loop closes and fills again. On arrival it swings shut once.
const FALL_STEP = Math.PI / 60;
const FALL_TURNS = 10;
const FALL_BACK = 3;
const fallViews = new Map<number, ReturnType<typeof makePenrose> & { rim: boolean[][] }>();
const fallView = (step: number) => {
  if (!fallViews.has(step)) {
    const view = makePenrose(12, 3, 4, true, 0.5, step * FALL_STEP, [-FALL_BACK * FALL_STEP, FALL_TURNS * FALL_STEP]);
    fallViews.set(step, { ...view, rim: rimOf(view.map, [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) });
  }
  return fallViews.get(step)!;
};

export function WaterfallScene({ scale = 5 }: { scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useFrames(ref, 12);
  const turn = useRef(still() ? 0 : FALL_TURNS);
  const aim = useRef(0);
  const dry = useRef(0);
  const opened = useRef(0);
  const { map: frameMap } = fallView(0);
  const { cols, rows } = size(frameMap);

  useEffect(() => {
    if (!ref.current) return;
    if (frame > 0) turn.current += Math.sign(aim.current - turn.current);
    const open = turn.current !== 0;
    const view = fallView(turn.current);
    opened.current = open ? opened.current + 1 : 0;
    dry.current = open ? Math.min(view.loop, dry.current + 1) : Math.max(0, dry.current - 3);
    const level = view.loop - dry.current;
    const water = Math.floor(frame * 0.75);

    const dots: Dot[] = [];
    // the water that leaves the open end falls clear of the canvas
    const { x, top } = view.spill;
    if (open && dry.current < view.loop) {
      const fell = Math.min(rows - top, opened.current * 4);
      for (let y = top; y < top + fell; y++) {
        const gap = y > top + 24 && hash(Math.floor((y - frame * 4) / 2)) > 0.6;
        // behind the bars, so hidden wherever a bar stands in front of it
        const behind = (cx: number) => y > top + 2 && !".D".includes(view.map[y]?.[cx] ?? ".");
        if (gap || behind(x)) continue;
        const c = (((y - frame * 4) % 5) + 5) % 5 === 0 ? "--accent-hi" : "--accent";
        dots.push([x, y, c]);
        if (y < top + 30 && !behind(x + 1)) dots.push([x + 1, y, c]);
      }
    }

    paint(ref.current, view.map, POLY_PAL, (px, py, ch) => {
      if (ch === "D") return ditherRim(view.rim)(px, py, ch);
      if (ch !== "W") return undefined;
      const f = view.flow[py][px];
      if (f > level) return "--dark";
      const d = (((f - water) % 4) + 4) % 4;
      return d === 0 ? "--accent-hi" : d === 1 ? "--accent" : "--accent-mid";
    }, dots);
  }, [frame]);

  const look = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const u = ((e.clientX - box.left) / box.width) * 2 - 1;
    aim.current = Math.abs(u) < 0.08 ? 0 : Math.max(-FALL_BACK, Math.min(FALL_TURNS, Math.round(u * (u < 0 ? FALL_BACK : FALL_TURNS) * 1.25)));
  };

  return (
    <canvas
      ref={ref}
      width={cols}
      height={rows}
      role="presentation"
      className="esc-fallart"
      onPointerMove={look}
      onPointerDown={look}
      onPointerLeave={() => (aim.current = 0)}
      onPointerCancel={() => (aim.current = 0)}
      style={canvasStyle(cols, scale)}
    />
  );
}

// The Necker cube: every edge drawn, the face read as nearer tinted. Every
// few seconds the tint slides through the cube to the other square, and the
// cube is inside out. With `flip`, a click or Enter sends it across by hand.
// a flat shadow of the cube's outline, dropped down and right
const dropShadow = (map: PixelMap, d: number): PixelMap => {
  const w = map[0].length + d;
  const out = [...map, ...Array.from({ length: d }, () => "")].map((row) => row.padEnd(w, "."));
  const hull = (row = "") => {
    const ink = [...row].map((ch, x) => (ch !== "." ? x : -1)).filter((x) => x >= 0);
    return ink.length ? [Math.min(...ink), Math.max(...ink)] : [1, 0];
  };
  return out.map((row, y) => {
    const [from, to] = hull(map[y - d]).map((x) => x + d);
    const [ownFrom, ownTo] = hull(map[y]);
    return [...row].map((ch, x) => (ch === "." && x >= from && x <= to && (x < ownFrom || x > ownTo) ? "D" : ch)).join("");
  });
};
const SLIDE = 8;
const NECKER = Array.from({ length: SLIDE + 1 }, (_, i) => dropShadow(makeNecker(40, 16, i / SLIDE, 2), 3));
const NECKER_PAL: Palette = { ...POLY_PAL, F: "--accent-dark", H: "--accent-mid" };
const NECKER_DITHER = NECKER.map((m) => ditherRim(rimOf(m, [[1, 0], [-1, 0], [0, 1], [0, -1]])));
// hold, slide across, hold, slide back; with an ease, so the slice leaves
// slowly, crosses fast and settles
const HOLD = 36;
const NECKER_CYCLE = 2 * (HOLD + SLIDE);
const EASE = [0, 0, 1, 2, 4, 6, 7, 8, 8];
const neckerAt = (t: number) => {
  const c = ((t % NECKER_CYCLE) + NECKER_CYCLE) % NECKER_CYCLE;
  if (c < HOLD) return 0;
  if (c < HOLD + SLIDE) return EASE[c - HOLD];
  if (c < 2 * HOLD + SLIDE) return SLIDE;
  return SLIDE - EASE[c - 2 * HOLD - SLIDE];
};

export function NeckerScene({ scale = 5, className, flip }: { scale?: number; className?: string; flip?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useFrames(ref, 12);
  const [shift, setShift] = useState(0);
  const t = frame + shift;
  const at = neckerAt(t);
  const side = at > SLIDE / 2 ? 1 : 0;
  const map = NECKER[at];
  const { cols, rows } = size(map);

  useEffect(() => {
    if (ref.current) paint(ref.current, map, NECKER_PAL, NECKER_DITHER[at]);
  }, [map, at]);

  const turn = () => {
    const c = ((t % NECKER_CYCLE) + NECKER_CYCLE) % NECKER_CYCLE;
    if (still()) return setShift((s) => s + (c < HOLD + SLIDE ? 2 * HOLD + SLIDE - c : NECKER_CYCLE - c));
    if (c < HOLD) setShift((s) => s + HOLD - c);
    else if (c >= HOLD + SLIDE && c < 2 * HOLD + SLIDE) setShift((s) => s + 2 * HOLD + SLIDE - c);
  };

  const canvas = <canvas ref={ref} width={cols} height={rows} className={flip ? undefined : className} role="presentation" style={canvasStyle(cols, scale)} />;
  if (!flip) return canvas;
  return (
    <button
      type="button"
      className={`esc-flip ${className ?? ""}`}
      aria-label="Necker cube: flip which face is in front"
      aria-pressed={side === 1}
      onClick={turn}
    >
      {canvas}
      <span className="hint" aria-hidden="true">&gt; click to flip</span>
    </button>
  );
}

// The wheel the waterfall turns, over the pool it pours into. The stream
// leaves the flume, breaks into spray on the paddles, the boards going down
// carry water, and the low ones dip into the pool and drip back.
// Twelve paddles, so ten steps of 3 degrees bring it back to where it started.
const WHEEL_R = 18;
const DROP = 16;
const TURN_STEPS = 10;
const STREAM_X = WHEEL_R + 6 + Math.round(WHEEL_R * 0.55);
// the flume the stream pours from: back lip, water, front plank, underside
const FLUME = (width: number) => {
  const from = STREAM_X - 16;
  const to = STREAM_X + 3;
  const row = (ch: string) => ".".repeat(from) + ch.repeat(to - from) + ".".repeat(width - to);
  return [row("K"), row("w"), row("w"), row("R"), row("S")];
};
const POOL_DEPTH = 5;
const WHEEL = Array.from({ length: TURN_STEPS }, (_, i) => {
  const wheel = makeWheel(WHEEL_R, (i * Math.PI) / 60);
  const blank = () => ".".repeat(wheel[0].length);
  return [blank(), ...FLUME(wheel[0].length), ...Array.from({ length: DROP - 6 }, blank), ...wheel, ...Array.from({ length: 3 }, blank)];
});
const WHEEL_W = WHEEL[0][0].length;
const WHEEL_H = WHEEL[0].length;
const POOL_TOP = WHEEL_H - POOL_DEPTH - 1;
const WHEEL_TOP = DROP;
const WHEEL_CX = WHEEL_R + 6;
const WHEEL_CY = WHEEL_TOP + WHEEL_R + 9;
const WHEEL_PAL: Palette = { R: "--bone", S: "--mid", H: "--dark", P: "--soft", K: "--dark" };
const STREAM_END = DROP + 4 + WHEEL_R + 6 - Math.round(Math.sqrt((WHEEL_R + 4) ** 2 - (WHEEL_R * 0.55) ** 2));

const wheelDots = (frame: number): Dot[] => {
  const dots: Dot[] = [];
  // spray where the stream meets the paddles: drops thrown up and out, falling back
  for (let k = 0; k < 9; k++) {
    const life = 9;
    const age = (frame + k * 3) % life;
    const seed = k * 31 + Math.floor((frame + k * 3) / life);
    const vx = (hash(seed) - 0.35) * 2.4;
    const vy = 1.2 + hash(seed + 1) * 1.6;
    const x = Math.round(STREAM_X + 1 + vx * age);
    const y = Math.round(STREAM_END - vy * age + 0.25 * age * age);
    if (y < POOL_TOP) dots.push([x, y, age < 4 ? "--accent-hi" : "--accent"]);
  }
  // water shed by the boards on their way down, falling to the pool
  for (let k = 0; k < 4; k++) {
    const life = 14;
    const age = (frame + k * 4) % life;
    const seed = k * 17 + Math.floor((frame + k * 4) / life);
    const x = Math.round(WHEEL_CX + WHEEL_R * (0.55 + hash(seed) * 0.4));
    const y = Math.round(WHEEL_CY + 4 + age * 1.5);
    if (y < POOL_TOP) dots.push([x, y, "--accent"]);
    else if (y < POOL_TOP + 2) dots.push([x - 1, POOL_TOP - 1, "--accent-hi"], [x + 1, POOL_TOP - 1, "--accent-hi"]);
  }
  return dots;
};

export function WheelScene({ scale = 6 }: { scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useFrames(ref, 12);
  const map = WHEEL[frame % TURN_STEPS];

  useEffect(() => {
    if (!ref.current) return;
    paint(ref.current, map, WHEEL_PAL, (x, y, ch) => {
      if (y >= POOL_TOP - 1) {
        // a stone trough: lit rims, mid walls and floor, water between
        const wall = x <= 3 || x >= WHEEL_W - 4;
        if (y === POOL_TOP - 1) return wall ? "--bone" : undefined;
        if (wall || y === WHEEL_H - 1) return x === 3 || x === WHEEL_W - 4 ? "--dark" : "--mid";
        if (ch === "R" || ch === "P") return y === POOL_TOP ? "--accent-hi" : "--accent-mid";
        if (y === POOL_TOP) return (x + (frame >> 1)) % 7 < 2 ? "--accent-hi" : "--accent";
        return (x * 3 + y * 5 + (frame >> 1)) % 11 ? "--accent-dark" : "--accent-mid";
      }
      if (ch === "w") return (((x - frame) % 4) + 4) % 4 < 2 ? "--accent" : "--accent-mid";
      // boards on the right, going down, carry the water they caught
      if (ch === "P" && x > WHEEL_CX + 2 && y > WHEEL_CY - WHEEL_R) return (x + y) % 3 ? "--accent-mid" : "--accent";
      const wobble = hash(Math.floor((y - frame) / 3)) > 0.7 ? 1 : 0;
      if (x < STREAM_X - (y > 12 ? wobble : 0) || x > STREAM_X + 2 + (y > 12 ? 1 - wobble : 0) || y < 6 || y > STREAM_END || ch === "R") return undefined;
      const d = (((y - frame * 2) % 5) + 5) % 5;
      return d === 0 ? "--accent-hi" : d < 3 ? "--accent" : "--accent-mid";
    }, wheelDots(frame));
  }, [map, frame]);

  return <canvas ref={ref} width={WHEEL_W} height={WHEEL_H} role="presentation" style={canvasStyle(WHEEL_W, scale)} />;
}

// Plays a run of frames once when the canvas first comes into view, and
// again on `replay`. Holds the last frame; a reader who asks for less motion
// only ever sees the finished piece.
function useBuild(ref: React.RefObject<HTMLElement | null>, count: number, fps: number) {
  const [frame, setFrame] = useState(count - 1);
  const timer = useRef<number | undefined>(undefined);
  const play = () => {
    if (still()) return;
    window.clearInterval(timer.current);
    let f = 0;
    setFrame(0);
    timer.current = window.setInterval(() => {
      f += 1;
      setFrame(Math.min(f, count - 1));
      if (f >= count - 1) window.clearInterval(timer.current);
    }, 1000 / fps);
  };
  useEffect(() => {
    const el = ref.current;
    if (!el || still()) return;
    setFrame(0);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      play();
    }, { threshold: 0.6 });
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(timer.current);
    };
  }, [ref, count]);
  return { frame, play };
}

// A project's construction, raised block by block when it scrolls into view
// and again when its card is pointed at.
export function Construction({ title, fallback, scale = 3 }: { title: string; fallback: PixelMap; scale?: number }) {
  const frames = constructionFrames(title) ?? [fallback];
  const ref = useRef<HTMLCanvasElement>(null);
  const { frame, play } = useBuild(ref, frames.length, 22);
  const map = frames[frame];
  const { cols, rows } = size(map);

  useEffect(() => {
    const card = ref.current?.closest("article");
    if (!card || frames.length < 2) return;
    card.addEventListener("pointerenter", play);
    return () => card.removeEventListener("pointerenter", play);
  }, [frames.length]);

  useEffect(() => {
    if (ref.current) paint(ref.current, map, POLY_PAL);
  }, [map]);

  return <canvas ref={ref} width={cols} height={rows} role="presentation" style={canvasStyle(cols, scale)} />;
}

// The figure on the essays' staircase. Each essay link is a step; the
// figure stands at the end of one tread. Left alone it climbs a step at a
// time and, from the top, is back at the foot without ever coming down.
// Point at an essay and it hops there, one step at a time.
const HOP = 6;
export function StairWalker({ list }: { list: React.RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = list.current;
    const me = ref.current;
    if (!host || !me) return;
    const links = [...host.querySelectorAll<HTMLElement>(".esc-steplink")];
    if (!links.length) return;
    const bottom = links.length - 1;
    const spot = (k: number): [number, number] => {
      const a = links[k];
      return [a.offsetLeft + a.offsetWidth + 12, a.offsetTop + a.offsetHeight - me.offsetHeight];
    };
    const put = ([x, y]: [number, number]) => {
      me.style.transform = `translate(${Math.round(x / 3) * 3}px, ${Math.round(y / 3) * 3}px)`;
    };
    let at = bottom;
    let goal: number | null = null;
    let busy = false;
    put(spot(at));
    me.style.opacity = "1";
    if (still()) return;

    const hop = (to: number, done: () => void) => {
      const [x0, y0] = spot(at);
      const [x1, y1] = spot(to);
      let f = 0;
      busy = true;
      const timer = window.setInterval(() => {
        f += 1;
        const t = f / HOP;
        put([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 30 * 4 * t * (1 - t)]);
        if (f < HOP) return;
        window.clearInterval(timer);
        at = to;
        busy = false;
        done();
      }, 1000 / 15);
    };
    const toward = () => {
      if (goal === null || busy || goal === at) return;
      hop(at + Math.sign(goal - at), toward);
    };
    let idle = 0;
    const clock = window.setInterval(() => {
      if (goal !== null || busy || document.hidden) return;
      idle += 1;
      if (idle < 3) return;
      idle = 0;
      if (at > 0) return hop(at - 1, () => {});
      // from the top step the figure is simply at the foot again
      me.style.opacity = "0";
      window.setTimeout(() => {
        at = bottom;
        put(spot(at));
        me.style.opacity = "1";
      }, 400);
    }, 600);
    const aim = (e: Event) => {
      const k = links.indexOf((e.target as Element).closest(".esc-steplink") as HTMLElement);
      if (k < 0) return;
      goal = k;
      toward();
    };
    const release = () => (goal = null);
    const onResize = () => !busy && put(spot(at));
    host.addEventListener("pointerover", aim);
    host.addEventListener("focusin", aim);
    host.addEventListener("pointerleave", release);
    host.addEventListener("focusout", release);
    window.addEventListener("resize", onResize);
    return () => {
      window.clearInterval(clock);
      host.removeEventListener("pointerover", aim);
      host.removeEventListener("focusin", aim);
      host.removeEventListener("pointerleave", release);
      host.removeEventListener("focusout", release);
      window.removeEventListener("resize", onResize);
    };
  }, [list]);

  return (
    <div ref={ref} className="esc-walker" aria-hidden="true">
      <Sprite map={WALKER_MAP} palette={POLY_PAL} scale={4} />
    </div>
  );
}
