import { describe, expect, it } from "vitest";
import { getPiece } from "@/data/catalog";
import {
  PLAN_SIZE,
  PricingError,
  buyoutCents,
  damageCents,
  lateFeePerDay,
  lossCents,
  netPlanRentalCents,
  planQuote,
  rentalCents,
} from "@/lib/pricing";

const blazer = getPiece("zara-blazer");
const referencePlan = ["zara-blazer", "zara-slip", "ca-camisa", "renner-vestido"];

describe("rentalCents", () => {
  it("aplica 15%, 25% e 40% do valor para 7, 14 e 30 dias", () => {
    expect(rentalCents(blazer, 7)).toBe(5235);
    expect(rentalCents(blazer, 14)).toBe(8725);
    expect(rentalCents(blazer, 30)).toBe(13960);
  });

  it("rejeita prazos fora de 7, 14 e 30", () => {
    expect(() => rentalCents(blazer, 10 as never)).toThrow(PricingError);
  });
});

describe("planQuote", () => {
  it("calcula o caso de referência: 4 peças = R$ 335,80", () => {
    const quote = planQuote(referencePlan.map(getPiece));
    expect(quote.full).toBe(36712);
    expect(quote.discount).toBe(3132);
    expect(quote.monthly).toBe(33580);
    expect(quote.lines).toHaveLength(PLAN_SIZE);
    expect(quote.lines.reduce((sum, line) => sum + line.net, 0)).toBe(quote.monthly);
  });

  it("dá 5% de desconto em Essencial e 10% em Premium", () => {
    const essential = getPiece("ca-camisa");
    const premium = getPiece("zara-blazer");
    expect(netPlanRentalCents(essential)).toBe(4556);
    expect(netPlanRentalCents(premium)).toBe(12564);
  });

  it.each([
    ["menos de 4 peças", referencePlan.slice(0, 3)],
    ["mais de 4 peças", [...referencePlan, "farm-saia"]],
    ["peças repetidas", ["zara-blazer", "zara-blazer", "ca-camisa", "renner-vestido"]],
  ])("rejeita %s", (_label, ids) => {
    expect(() => planQuote(ids.map(getPiece))).toThrow(PricingError);
  });
});

describe("buyoutCents", () => {
  it("cobra 70% do valor menos o aluguel líquido já pago", () => {
    expect(buyoutCents(blazer, 0)).toBe(24430);
    expect(buyoutCents(blazer, 1)).toBe(11866);
  });

  it("nunca fica negativo", () => {
    expect(buyoutCents(blazer, 2)).toBe(0);
    expect(buyoutCents(blazer, 6)).toBe(0);
  });

  it("rejeita meses negativos ou fracionados", () => {
    expect(() => buyoutCents(blazer, -1)).toThrow(PricingError);
    expect(() => buyoutCents(blazer, 1.5)).toThrow(PricingError);
  });
});

describe("multas", () => {
  it("atraso: diária do aluguel de 30 dias mais 50%", () => {
    expect(lateFeePerDay(blazer)).toBe(698);
  });

  it("dano leve = 15% do valor; grave = valor menos aluguel pago; perda = valor", () => {
    expect(damageCents(blazer, "leve")).toBe(5235);
    expect(damageCents(blazer, "grave")).toBe(22336);
    expect(lossCents(blazer)).toBe(34900);
  });

  it("rejeita tipo de dano desconhecido", () => {
    expect(() => damageCents(blazer, "enorme" as never)).toThrow(PricingError);
  });
});
