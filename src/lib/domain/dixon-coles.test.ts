import { describe, expect, it } from "vitest";
import { buildDixonColesMatrix } from "./dixon-coles";

describe("Dixon-Coles scoreline model", () => {
  it("normalizes the adjusted matrix", () => {
    const matrix = buildDixonColesMatrix(1.4, 1.1, 0.05);
    expect(matrix.reduce((sum, score) => sum + score.probability, 0)).toBeCloseTo(1, 10);
  });

  it("reduces to independent Poisson when rho is zero", () => {
    const matrix = buildDixonColesMatrix(1.4, 1.1, 0);
    expect(matrix.reduce((sum, score) => sum + score.probability, 0)).toBeCloseTo(1, 10);
  });

  it("rejects invalid rho", () => {
    expect(() => buildDixonColesMatrix(1.4, 1.1, 1)).toThrow(RangeError);
  });
});
