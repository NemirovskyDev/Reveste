import { describe, expect, it } from "vitest";
import { computeHangerSlots, pointOnStadium, stadiumPerimeter } from "@/components/three/rackLayout";

const RX = 1.45;
const RZ = 0.68;
const L = RX - RZ;

/** Distância de um ponto à pista (stadium); 0 quando está exatamente sobre ela. */
function distanceToTrack(x: number, z: number): number {
  return Math.abs(x) <= L ? Math.abs(Math.abs(z) - RZ) : Math.abs(Math.hypot(Math.abs(x) - L, z) - RZ);
}

describe("computeHangerSlots", () => {
  it("devolve lista vazia para 0 e um único slot na frente para 1", () => {
    expect(computeHangerSlots(0, RX, RZ)).toEqual([]);
    expect(computeHangerSlots(-3, RX, RZ)).toEqual([]);
    const [only, ...rest] = computeHangerSlots(1, RX, RZ);
    expect(rest).toHaveLength(0);
    expect(only.x).toBeCloseTo(0);
    expect(only.z).toBeCloseTo(RZ);
    expect(only.angle).toBeCloseTo(0);
  });

  it("espaça os slots igualmente em comprimento de arco", () => {
    const perimeter = stadiumPerimeter(RX, RZ);
    for (const count of [2, 5, 6, 9, 14]) {
      const slots = computeHangerSlots(count, RX, RZ);
      expect(slots).toHaveLength(count);
      slots.forEach((slot, i) => {
        const next = slots[(i + 1) % count];
        const gap = (next.arc - slot.arc + perimeter) % perimeter;
        expect(gap).toBeCloseTo(perimeter / count, 9);
      });
    }
  });

  it("mantém todos os slots exatamente sobre a pista", () => {
    for (const slot of computeHangerSlots(11, RX, RZ)) {
      expect(distanceToTrack(slot.x, slot.z)).toBeLessThan(1e-9);
    }
  });

  it("é simétrico em x (slot i espelha o slot count - i)", () => {
    for (const count of [4, 6, 7, 10]) {
      const slots = computeHangerSlots(count, RX, RZ);
      slots.forEach((slot, i) => {
        const mirror = slots[(count - i) % count];
        expect(slot.x).toBeCloseTo(-mirror.x, 9);
        expect(slot.z).toBeCloseTo(mirror.z, 9);
        expect(Math.sin(slot.angle)).toBeCloseTo(-Math.sin(mirror.angle), 9);
        expect(Math.cos(slot.angle)).toBeCloseTo(Math.cos(mirror.angle), 9);
      });
    }
  });

  it("aponta a peça para fora: frente olha +z e fundo olha -z", () => {
    const [front] = computeHangerSlots(4, RX, RZ);
    const back = computeHangerSlots(4, RX, RZ)[2];
    expect(Math.cos(front.angle)).toBeCloseTo(1);
    expect(Math.cos(back.angle)).toBeCloseTo(-1);
  });

  it("dá a volta: arco acima do perímetro retorna ao início", () => {
    const perimeter = stadiumPerimeter(RX, RZ);
    const a = pointOnStadium(0.3, RX, RZ);
    const b = pointOnStadium(0.3 + perimeter, RX, RZ);
    expect(b.x).toBeCloseTo(a.x);
    expect(b.z).toBeCloseTo(a.z);
  });

  it("rejeita raios inválidos", () => {
    expect(() => computeHangerSlots(3, 0, RZ)).toThrow(RangeError);
    expect(() => computeHangerSlots(3, RX, Number.NaN)).toThrow(RangeError);
  });
});
