import { describe, expect, test } from "bun:test";
import { makeNecker, makePenrose } from "../../client/src/components/escher/geometry";

const dims = (map: string[]) => [map[0].length, map.length];

describe("makeNecker", () => {
  test("the slice slides inside a fixed silhouette", () => {
    const [back, mid, front] = [0, 0.5, 1].map((f) => makeNecker(14, 6, f));
    expect(dims(mid)).toEqual(dims(back));
    expect(dims(front)).toEqual(dims(back));
    const silhouette = (map: string[]) => map.map((r) => [r.search(/[^.]/), r.length - [...r].reverse().join("").search(/[^.]/)]);
    expect(silhouette(mid)).toEqual(silhouette(back));
    expect(silhouette(front)).toEqual(silhouette(back));
  });
});

describe("makePenrose", () => {
  test("every turn in the room shares one frame", () => {
    const room = [-0.15, 0.5];
    const sizes = [0, -0.15, 0.2, 0.5].map((t) => dims(makePenrose(12, 3, 4, true, 0.5, t, room).map));
    expect(new Set(sizes.map(String)).size).toBe(1);
  });
});
