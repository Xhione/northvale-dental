import { describe, expect, it } from "vitest";
import { fillToothField, smin, toothSdf } from "@/components/site/three/tooth-shape";

describe("tooth shape", () => {
  it("has a crown, two separate roots and empty space around", () => {
    expect(toothSdf([0, 0.35, 0])).toBeLessThan(0); // inside the crown
    expect(toothSdf([-0.3, -0.5, 0.04])).toBeLessThan(0); // left root
    expect(toothSdf([0.33, -0.5, -0.05])).toBeLessThan(0); // right root
    expect(toothSdf([0, -0.6, 0])).toBeGreaterThan(0); // gap between the roots
    expect(toothSdf([0.9, 0.9, 0.9])).toBeGreaterThan(0); // far away
  });

  it("fits inside the marching-cubes box (the border of the field is outside)", () => {
    const size = 24;
    const field = new Float32Array(size ** 3);
    fillToothField(field, size);
    for (let i = 0; i < size; i++) {
      expect(field[i]).toBeLessThan(0); // first row of the box
      expect(field[size ** 3 - 1 - i]).toBeLessThan(0); // last row
    }
    expect(Math.max(...field)).toBeGreaterThan(0);
  });

  it("smooth minimum is never above the plain minimum", () => {
    expect(smin(0.1, 0.12, 0.1)).toBeLessThanOrEqual(0.1);
    expect(smin(-1, 2, 0.1)).toBe(-1);
  });
});
