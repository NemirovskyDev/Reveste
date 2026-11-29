import { describe, expect, it } from "vitest";
import { normalizeSimulation, simulatePlan } from "@/lib/planSimulator";

describe("simulatePlan", () => {
  it("4 peças Essencial de R$ 200: aluguel 40% e desconto de 5%", () => {
    const sim = simulatePlan({ valueReais: 200, premiumCount: 0 });
    expect(sim.lines).toHaveLength(4);
    expect(sim.full).toBe(4 * 8000);
    expect(sim.discount).toBe(4 * 400);
    expect(sim.monthly).toBe(4 * 7600);
    expect(sim.savingsPercent).toBe(5);
  });

  it("4 peças Premium: desconto de 10%", () => {
    const sim = simulatePlan({ valueReais: 200, premiumCount: 4 });
    expect(sim.monthly).toBe(4 * 7200);
    expect(sim.savingsPercent).toBe(10);
  });

  it("mensalidade = aluguel − desconto e cresce com mais peças Premium (desconto maior)", () => {
    const a = simulatePlan({ valueReais: 350, premiumCount: 1 });
    const b = simulatePlan({ valueReais: 350, premiumCount: 3 });
    expect(a.monthly).toBe(a.full - a.discount);
    expect(b.monthly).toBeLessThan(a.monthly);
  });
});

describe("normalizeSimulation", () => {
  it("limita à faixa dos sliders e trata NaN", () => {
    expect(normalizeSimulation({ valueReais: 5, premiumCount: -3 })).toEqual({ valueReais: 100, premiumCount: 0 });
    expect(normalizeSimulation({ valueReais: 99999, premiumCount: 9 })).toEqual({ valueReais: 800, premiumCount: 4 });
    expect(normalizeSimulation({ valueReais: Number.NaN, premiumCount: Number.NaN })).toEqual({ valueReais: 100, premiumCount: 0 });
  });

  it("alinha o valor ao passo de R$ 10", () => {
    expect(normalizeSimulation({ valueReais: 234, premiumCount: 2 }).valueReais).toBe(230);
  });
});
