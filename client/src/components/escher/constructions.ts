import { makeVoxels, type PixelMap, type Voxel } from "./geometry";

// One small voxel construction per featured project (home and the projects page), each a picture of what
// the software does, in the same projection and light as the tribar.

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: 0 | 1 = 0): Voxel[] => {
  const out: Voxel[] = [];
  for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) out.push([x, y, z, m]);
  return out;
};

const CELL = 3;

const MODELS: Record<string, Voxel[]> = {
  // a chat bubble with the typing dots
  "SmartHow Workspace Agent": [
    ...box(0, 0, 0, 7, 5, 1),
    ...box(1, 5, 0, 2, 6, 1),
    ...box(1, 2, 1, 2, 3, 2, 1),
    ...box(3, 2, 1, 4, 3, 2, 1),
    ...box(5, 2, 1, 6, 3, 2, 1),
  ],
  // pages dropping into an open crate
  "Document Asset Ingestion": [
    ...box(0, 0, 0, 5, 5, 1),
    ...box(0, 0, 1, 1, 5, 4),
    ...box(1, 0, 1, 5, 1, 4),
    ...box(4, 1, 1, 5, 5, 2),
    ...box(1, 4, 1, 4, 5, 2),
    ...box(1, 1, 1, 4, 4, 2, 1),
    ...box(1, 1, 5, 4, 4, 6, 1),
  ],
  // a live bar chart, the busiest process lit
  "Mr. Argus": [
    ...box(0, 0, 0, 7, 3, 1),
    ...box(0, 1, 1, 1, 2, 3),
    ...box(2, 1, 1, 3, 2, 5),
    ...box(4, 1, 1, 5, 2, 7, 1),
    ...box(6, 1, 1, 7, 2, 4),
  ],
  // a briefcase, its handle open
  "Smells Like Job Spirit": [
    ...box(0, 0, 0, 8, 3, 5),
    ...box(1, 1, 5, 2, 2, 8),
    ...box(6, 1, 5, 7, 2, 8),
    ...box(1, 1, 8, 7, 2, 9),
    ...box(3, 3, 2, 5, 4, 3, 1),
  ],
  // a commit graph: a branch forks off the main line and merges back
  "Arachne": [
    ...box(0, 0, 0, 1, 1, 10),
    ...box(1, 0, 2, 5, 1, 3),
    ...box(5, 0, 2, 6, 1, 8),
    ...box(1, 0, 7, 5, 1, 8),
    ...box(5, 0, 4, 6, 1, 6, 1),
    ...box(0, 0, 10, 1, 1, 11, 1),
  ],
  // a padlock, its keyhole lit
  "Cerberus": [
    ...box(0, 0, 0, 6, 3, 5),
    ...box(1, 1, 5, 2, 2, 8),
    ...box(4, 1, 5, 5, 2, 8),
    ...box(1, 1, 8, 5, 2, 9),
    ...box(2, 3, 2, 4, 4, 3, 1),
    ...box(2, 3, 1, 3, 4, 2, 1),
  ],
  // one figure on a plinth, words standing around it, the one that sticks lit
  "Rashomon": [
    ...box(0, 0, 0, 9, 9, 1),
    ...box(3, 3, 1, 5, 5, 8),
    ...box(6, 1, 1, 8, 2, 3),
    ...box(1, 6, 1, 2, 8, 4),
    ...box(6, 7, 1, 8, 8, 2),
    ...box(1, 1, 1, 2, 3, 2),
    ...box(6, 3, 1, 7, 5, 5, 1),
  ],
  // a page: a line struck, a suggestion lit beside it
  "Desafinado": [
    ...box(0, 0, 0, 7, 1, 9),
    ...box(1, 1, 7, 6, 2, 8),
    ...box(1, 1, 5, 4, 2, 6),
    ...box(1, 1, 3, 6, 2, 4, 1),
    ...box(1, 1, 1, 5, 2, 2),
  ],
  // an hourglass, the sand that has run lit at the bottom
  "Chrono Digger": [
    ...box(0, 0, 0, 5, 5, 1),
    ...box(0, 0, 10, 5, 5, 11),
    ...box(4, 0, 1, 5, 1, 10),
    ...box(0, 4, 1, 1, 5, 10),
    ...box(1, 1, 1, 4, 4, 3, 1),
    ...box(2, 2, 3, 3, 3, 4, 1),
    ...box(2, 2, 4, 3, 3, 6),
    ...box(1, 1, 6, 4, 4, 8),
    ...box(1, 1, 8, 4, 4, 10, 1),
  ],
  // a door frame with a parcel at the step
  "NaPorta Platform": [
    ...box(0, 0, 0, 1, 1, 7),
    ...box(4, 0, 0, 5, 1, 7),
    ...box(0, 0, 7, 5, 1, 8),
    ...box(1, 0, 0, 4, 1, 1),
    ...box(1, 2, 0, 4, 4, 2, 1),
  ],
};

// a staircase that climbs to a lit landing, for the essays
const STAIRS: Voxel[] = [0, 1, 2, 3].flatMap((i) => [
  ...box(0, (3 - i) * 2, 0, 3, (3 - i) * 2 + 2, i * 2 + 1),
  ...box(0, (3 - i) * 2, i * 2 + 1, 3, (3 - i) * 2 + 2, i * 2 + 2, i === 3 ? 1 : 0),
]);

// a question mark, extruded, for "Philosophy, really?"
const QUESTION: Voxel[] = [
  ...box(1, 0, 9, 5, 2, 10),
  ...box(0, 0, 7, 1, 2, 9),
  ...box(5, 0, 6, 6, 2, 9),
  ...box(3, 0, 5, 5, 2, 6),
  ...box(3, 0, 3, 4, 2, 5),
  ...box(3, 0, 0, 4, 2, 1, 1),
];

export const STAIRS_MAP = makeVoxels(STAIRS, 4);
export const QUESTION_MAP = makeVoxels(QUESTION, 3);

export const CONSTRUCTIONS: Record<string, PixelMap> = Object.fromEntries(
  Object.entries(MODELS).map(([title, voxels]) => [title, makeVoxels(voxels, CELL)]),
);

// The construction raised block by block: ground first, each block dropped
// from two cells up. The last frame is the finished model.
const LIFT = 2;
const STEPS = 16;
export function buildFrames(voxels: Voxel[], cell = CELL): PixelMap[] {
  const order = [...voxels].sort((a, b) => a[2] - b[2] || a[0] + a[1] - (b[0] + b[1]));
  const lands = order.map((_, i) => Math.floor((i * STEPS) / order.length) + LIFT);
  const frame = [...voxels, ...voxels.map(([x, y, z, m]): Voxel => [x, y, z + LIFT, m])];
  return Array.from({ length: STEPS + LIFT + 1 }, (_, f) =>
    makeVoxels(
      order.flatMap(([x, y, z, m], i): Voxel[] => (f < lands[i] - LIFT ? [] : [[x, y, z + Math.max(0, lands[i] - f), m]])),
      cell,
      frame,
    ),
  );
}

const builds = new Map<string, PixelMap[]>();
export const constructionFrames = (title: string) => {
  if (!MODELS[title]) return undefined;
  if (!builds.has(title)) builds.set(title, buildFrames(MODELS[title]));
  return builds.get(title);
};

// A walker that climbs the stairs forever: rests on each step, hops to the
// next, and from the lit landing is back at the foot without ever going down.
const hop: [number, number][] = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0.5], [-1, 1.5], [-2, 2]];
const WALKER_PATH: [number, number][] = [0, 1, 2].flatMap((i) => hop.map(([dy, dz]): [number, number] => [(3 - i) * 2 + dy, i * 2 + 2 + dz]));
const walker = (y: number, z: number): Voxel[] => [[1, y, z, 1], [1, y, z + 1, 1]];
const STAIRS_FRAME = [...STAIRS, ...walker(0, 8)];
// the walker is drawn over the stairs: nothing it passes stands in front of it
const over = (base: PixelMap, top: PixelMap) => base.map((row, y) => [...row].map((ch, x) => (top[y][x] !== "." ? top[y][x] : ch)).join(""));
const STAIRS_BASE = makeVoxels(STAIRS, 4, STAIRS_FRAME);
const withWalker = ([y, z]: [number, number]) => over(STAIRS_BASE, makeVoxels(walker(y, z), 4, STAIRS_FRAME));
export const STAIRS_FRAMES: PixelMap[] = [
  ...WALKER_PATH.map(withWalker),
  ...Array.from({ length: 5 }, () => withWalker([0, 8])),
  STAIRS_BASE,
];
