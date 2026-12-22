import { describe, expect, test } from "bun:test";
import { readdir, readFile } from "fs/promises";
import path from "path";
import { WIDGET_KEYS } from "../../client/src/components/blog/widgetKeys";
import { FORMS, GOALS, GUESSES, lit, rule } from "../../client/src/components/blog/logic";
import { FRESH_RACE, flagsProblem, race, type Race, type RaceAction } from "../../client/src/components/blog/raceMachine";

const CONTENT = path.join(import.meta.dir, "../../client/src/lib/blog/content");

const widgetRefs = async () => {
  const slugs = await readdir(CONTENT);
  const files = await Promise.all(
    slugs.flatMap((slug) => ["en.md", "pt.md"].map((f) => readFile(path.join(CONTENT, slug, f), "utf8").catch(() => ""))),
  );
  return files.flatMap((md) => [...md.matchAll(/!\[[^\]]*\]\((#[\w-]+)\)/g)].map((m) => m[1]));
};

describe("widget keys", () => {
  test("every widget a post embeds exists, and every widget is embedded", async () => {
    const refs = new Set(await widgetRefs());
    expect([...refs].sort()).toEqual([...WIDGET_KEYS].sort());
  });
});

describe("validity", () => {
  const valid = (id: string) => {
    const form = FORMS.find((f) => f.id === id)!;
    return [true, false].every((a) => [true, false].every((b) => !((!a || b) && form.minor({ a, b })) || form.conclusion({ a, b })));
  };

  test.each([
    ["mp", true],
    ["mt", true],
    ["ac", false],
    ["da", false],
  ])("%s valid: %p", (id, expected) => {
    expect(valid(id)).toBe(expected);
  });
});

describe("shannon bench", () => {
  const wirings = [true, false].flatMap((series) => [true, false].flatMap((notA) => [true, false].map((notB) => ({ series, notA, notB }))));
  const rows: [boolean, boolean][] = [[true, true], [true, false], [false, true], [false, false]];

  test("two switches in a row make AND, side by side make OR", () => {
    expect(rows.map(([a, b]) => lit({ series: true, notA: false, notB: false }, a, b))).toEqual([true, false, false, false]);
    expect(rows.map(([a, b]) => lit({ series: false, notA: false, notB: false }, a, b))).toEqual([true, true, true, false]);
  });

  test.each(GOALS.map((g) => [g.id, g.table] as const))("%s can be wired", (_, table) => {
    expect(wirings.some((w) => rows.every(([a, b], i) => lit(w, a, b) === table[i]))).toBe(true);
  });
});

describe("2-4-6", () => {
  const small = [1, 2, 3, 4, 5, 6, 8, 10].flatMap((a) => [1, 2, 3, 4, 5, 6, 8, 10].flatMap((b) => [1, 2, 3, 4, 5, 6, 8, 10].map((c) => [a, b, c] as [number, number, number])));

  test("2, 4, 6 follows the rule and fits every guess", () => {
    expect(rule([2, 4, 6])).toBe(true);
    expect(GUESSES.every((g) => g.test([2, 4, 6]))).toBe(true);
  });

  test.each(GUESSES.filter((g) => g.id !== "up").map((g) => [g.id, g] as const))("some triple tells %s apart from the rule", (_, g) => {
    expect(small.some((t) => g.test(t) !== rule(t))).toBe(true);
  });
});

describe("request race", () => {
  const run = (...actions: RaceAction[]) => actions.reduce(race, FRESH_RACE);
  const settle = (r: Race) => {
    let s = r;
    while (s.flights.length) s = race(s, { type: "tick" });
    return s;
  };

  test("cats then dogs: the slow cats reply lands last", () => {
    const end = settle(run({ type: "tap", album: "cats", wifi: true }, { type: "tap", album: "dogs", wifi: true }));
    expect(end.machine).toMatchObject({ state: "data", album: "dogs" });
    expect(end.flags).toMatchObject({ tab: "dogs", data: "cats" });
    expect(flagsProblem(end.flags)).toBe("wrong");
    expect(end.log.filter((l) => l.event.kind === "ignored")).toHaveLength(1);
  });

  test("tapping the same album twice ignores the first reply", () => {
    const end = settle(run({ type: "tap", album: "cats", wifi: true }, { type: "tick" }, { type: "tap", album: "cats", wifi: true }));
    expect(end.machine).toMatchObject({ state: "data", album: "cats" });
    expect(end.log.filter((l) => l.event.kind === "ignored")).toHaveLength(1);
  });

  test("a failure under a pending reply leaves the booleans saying two things", () => {
    const end = settle(run({ type: "tap", album: "cats", wifi: true }, { type: "tap", album: "dogs", wifi: false }));
    expect(end.machine).toMatchObject({ state: "error", album: "dogs" });
    expect(end.flags).toMatchObject({ error: true, data: "cats" });
    expect(end.bad).toBeGreaterThan(0);
  });

  test("one tap at a time never shows an impossible screen", () => {
    const end = settle(run({ type: "tap", album: "dogs", wifi: true }));
    expect(end.bad).toBe(0);
    expect(end.machine).toMatchObject({ state: "data", album: "dogs" });
  });
});
