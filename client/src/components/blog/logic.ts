export const ROWS: [boolean, boolean][] = [
  [true, true],
  [true, false],
  [false, true],
  [false, false],
];

export type Row = { a: boolean; b: boolean };
export type Form = {
  id: string;
  minor: (r: Row) => boolean;
  conclusion: (r: Row) => boolean;
  symbols: [string, string, string];
};

export const ROW_OBJECTS: Row[] = ROWS.map(([a, b]) => ({ a, b }));
export const implies = ({ a, b }: Row) => !a || b;

export const FORMS: Form[] = [
  { id: "mp", minor: (r) => r.a, conclusion: (r) => r.b, symbols: ["A → B", "A", "B"] },
  { id: "ac", minor: (r) => r.b, conclusion: (r) => r.a, symbols: ["A → B", "B", "A"] },
  { id: "mt", minor: (r) => !r.b, conclusion: (r) => !r.a, symbols: ["A → B", "¬B", "¬A"] },
  { id: "da", minor: (r) => !r.a, conclusion: (r) => !r.b, symbols: ["A → B", "¬A", "¬B"] },
];

export type Wiring = { series: boolean; notA: boolean; notB: boolean };

export const contacts = (w: Wiring, a: boolean, b: boolean) => [w.notA ? !a : a, w.notB ? !b : b] as const;
export const lit = (w: Wiring, a: boolean, b: boolean) => {
  const [ca, cb] = contacts(w, a, b);
  return w.series ? ca && cb : ca || cb;
};

export const GOALS = [
  { id: "and", table: [true, false, false, false] },
  { id: "or", table: [true, true, true, false] },
  { id: "if", table: [true, false, true, true] },
  { id: "nand", table: [false, true, true, true] },
  { id: "nor", table: [false, false, false, true] },
];

export type Triple = [number, number, number];

export const rule = ([a, b, c]: Triple) => a < b && b < c;

export const GUESSES: { id: string; test: (t: Triple) => boolean }[] = [
  { id: "plus2", test: ([a, b, c]) => b - a === 2 && c - b === 2 && a % 2 === 0 },
  { id: "step", test: ([a, b, c]) => b - a === c - b && b > a },
  { id: "even", test: (t) => t.every((n) => n % 2 === 0) },
  { id: "sum", test: ([a, b, c]) => a + b === c },
  { id: "up", test: rule },
];

