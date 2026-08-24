import { describe, it, expect } from "vitest";
import { kopecksToRubles, rublesToKopecks, formatRubles } from "@/lib/money";

describe("money", () => {
  it("converts kopecks to rubles without float drift", () => {
    expect(kopecksToRubles(20000)).toBe(200);
    expect(kopecksToRubles(19999)).toBeCloseTo(199.99);
  });

  it("converts rubles to kopecks", () => {
    expect(rublesToKopecks(200)).toBe(20000);
    expect(rublesToKopecks(199.99)).toBe(19999);
  });

  it("formats rubles for display", () => {
    expect(formatRubles(20000)).toContain("200");
    expect(formatRubles(20000)).toContain("₽");
  });
});
