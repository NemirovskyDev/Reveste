import { describe, expect, it } from "vitest";
import { getPiece } from "@/data/catalog";
import { buyoutAfterRentalCents, buyoutCents, rentalCents, rentalPaidCents } from "@/lib/pricing";

const blazer = getPiece("zara-blazer");

describe("compra depois do aluguel", () => {
  it("o aluguel avulso abate conforme o prazo: mais dias, menos a pagar", () => {
    const after = (days: 7 | 14 | 30) => buyoutAfterRentalCents(blazer, { kind: "rental", days });
    expect(after(7)).toBeGreaterThan(after(14));
    expect(after(14)).toBeGreaterThan(after(30));
    expect(after(7)).toBe(buyoutCents(blazer, 0) - rentalCents(blazer, 7));
  });

  it("no plano, 1 mês ainda deixa saldo e 2 ou 3 meses quitam, nunca abaixo de zero", () => {
    expect(buyoutAfterRentalCents(blazer, { kind: "plan", months: 1 })).toBeGreaterThan(0);
    expect(buyoutAfterRentalCents(blazer, { kind: "plan", months: 2 })).toBe(0);
    expect(buyoutAfterRentalCents(blazer, { kind: "plan", months: 3 })).toBe(0);
  });

  it("buyoutCents continua igual ao cálculo por meses de plano", () => {
    expect(buyoutCents(blazer, 1)).toBe(buyoutAfterRentalCents(blazer, { kind: "plan", months: 1 }));
    expect(rentalPaidCents(blazer, { kind: "plan", months: 0 })).toBe(0);
  });

  it("rejeita meses inválidos", () => {
    expect(() => buyoutCents(blazer, -1)).toThrow();
    expect(() => buyoutCents(blazer, 1.5)).toThrow();
  });
});
