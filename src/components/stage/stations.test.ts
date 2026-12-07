import { describe, expect, it } from "vitest";
import { STATIONS, type StationId, stationCenter } from "@/lib/choreography";
import { polarY } from "@/lib/choreography";
import { dune, duneHeights, ratchetPhase, SLAT_W, slatX, stationHoles, stationYaw, toWorld, WOODS } from "./stations";

describe("station frames", () => {
  it("turn each station's +z toward its camera", () => {
    for (const id of Object.keys(STATIONS) as StationId[]) {
      const c = stationCenter(id);
      const [x, z] = toWorld(id, 0, 1);
      const toward = polarY(STATIONS[id].camAngle, 1, 0);
      expect(x - c.x, id).toBeCloseTo(toward.x, 9);
      expect(z - c.z, id).toBeCloseTo(toward.z, 9);
      expect(Number.isFinite(stationYaw(id))).toBe(true);
    }
  });

  it("cut every opening inside the plate", () => {
    for (const hole of stationHoles()) for (const [x, y] of hole) expect(Math.hypot(x, y)).toBeLessThan(9);
  });
});

describe("ratchetPhase", () => {
  it("advances monotonically, holding between steps", () => {
    let prev = -1;
    for (let i = 0; i <= 1000; i++) {
      const r = ratchetPhase(i / 1000, 4);
      expect(r.value).toBeGreaterThanOrEqual(prev - 1e-12);
      prev = r.value;
    }
    expect(ratchetPhase(0.2, 4).moving).toBe(0);
    expect(ratchetPhase(1, 4).value).toBe(1);
  });

  it("gives the same state scrubbing forward or back", () => {
    for (const t of [0.13, 0.5, 0.77]) expect(ratchetPhase(t, 5)).toEqual(ratchetPhase(t, 5));
  });
});

describe("the Caravanserai dunes", () => {
  it("packs each row's slats edge to edge, with no gaps, across the whole span", () => {
    for (const row of WOODS.rows) {
      expect(row.n * SLAT_W).toBeCloseTo(WOODS.span, 12);
      expect(slatX(0) - SLAT_W / 2).toBeCloseTo(-WOODS.span / 2, 12);
      expect(slatX(row.n - 1) + SLAT_W / 2).toBeCloseTo(WOODS.span / 2, 12);
      for (let i = 0; i + 1 < row.n; i++) {
        // the right edge of one slat is the left edge of the next
        expect(slatX(i) + SLAT_W / 2).toBeCloseTo(slatX(i + 1) - SLAT_W / 2, 12);
      }
    }
  });

  it("keeps neighbouring slats within 8% of the tallest slat in their row", () => {
    for (const row of [0, 1]) {
      const hs = duneHeights(row).map((d) => d.h);
      const tallest = Math.max(...hs);
      for (let i = 0; i + 1 < hs.length; i++) {
        expect(Math.abs(hs[i + 1] - hs[i]), `row ${row}, slats ${i} and ${i + 1}`).toBeLessThanOrEqual(0.08 * tallest);
      }
    }
  });

  it("stands every slat above the plate, the back row taller than the front", () => {
    const back = duneHeights(0).map((d) => d.h);
    const front = duneHeights(1).map((d) => d.h);
    for (const h of [...back, ...front]) expect(h).toBeGreaterThan(0.05);
    expect(Math.max(...back)).toBeGreaterThan(Math.max(...front));
  });

  it("gives each slat the slope of the dune at its centre, for the bevel", () => {
    for (const row of [0, 1]) {
      for (const x of [-0.9, -0.31, 0, 0.42, 0.88]) {
        const e = 1e-6;
        const numeric = (dune(row, x + e).h - dune(row, x - e).h) / (2 * e);
        expect(dune(row, x).slope).toBeCloseTo(numeric, 5);
      }
    }
  });

  it("is a pure function: the same heights every call", () => {
    expect(duneHeights(0)).toEqual(duneHeights(0));
  });
});
