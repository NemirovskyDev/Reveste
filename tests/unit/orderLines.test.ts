import { describe, expect, it } from "vitest";
import { buildOrderLines, summarizeBag } from "@/lib/orderLines";
import type { CartLine, PlanSlot } from "@/store/sanitize";

const fullPlan: PlanSlot[] = [
  { pieceId: "zara-blazer", size: "M" },
  { pieceId: "zara-slip", size: "M" },
  { pieceId: "ca-camisa", size: "P" },
  { pieceId: "renner-vestido", size: "G" },
];
const rental: CartLine[] = [{ pieceId: "farm-saia", size: "M", days: 7 }];

describe("summarizeBag", () => {
  it("plano completo: mensalidade de R$ 335,80", () => {
    const summary = summarizeBag(fullPlan, []);
    expect(summary.hasPlan).toBe(true);
    expect(summary.planCents).toBe(33580);
    expect(summary.rentalsCents).toBe(0);
    expect(summary.subtotalCents).toBe(33580);
    expect(summary.pieceCount).toBe(4);
  });

  it("mostra a economia do plano completo", () => {
    const summary = summarizeBag(fullPlan, []);
    expect(summary.planFullCents).toBe(36712);
    expect(summary.planDiscountCents).toBe(3132);
    expect(summary.planFullCents - summary.planDiscountCents).toBe(summary.planCents);
  });

  it("plano incompleto não entra na conta, mas é contado como pendente", () => {
    const summary = summarizeBag(fullPlan.slice(0, 2), rental);
    expect(summary.hasPlan).toBe(false);
    expect(summary.planCents).toBe(0);
    expect(summary.pendingPlanSlots).toBe(2);
    expect(summary.pendingPlanCents).toBe(12564 + 10764);
    expect(summary.planDiscountCents).toBe(0);
    expect(summary.rentalsCents).toBe(5835);
    expect(summary.pieceCount).toBe(1);
  });

  it("soma plano e avulsos", () => {
    const summary = summarizeBag(fullPlan, rental);
    expect(summary.subtotalCents).toBe(33580 + 5835);
    expect(summary.pieceCount).toBe(5);
  });

  it("sacola vazia", () => {
    const summary = summarizeBag([], []);
    expect(summary).toMatchObject({ hasPlan: false, subtotalCents: 0, pieceCount: 0, canCheckout: false });
  });

  it("só pode ir ao pagamento com plano completo ou ao menos um aluguel", () => {
    expect(summarizeBag(fullPlan, []).canCheckout).toBe(true);
    expect(summarizeBag([], rental).canCheckout).toBe(true);
    expect(summarizeBag(fullPlan.slice(0, 3), []).canCheckout).toBe(false);
  });
});

describe("buildOrderLines", () => {
  it("gera 4 linhas de plano com o preço líquido de cada peça", () => {
    const lines = buildOrderLines(fullPlan, []);
    expect(lines).toHaveLength(4);
    expect(lines.every((line) => line.kind === "plan")).toBe(true);
    expect(lines.reduce((sum, line) => sum + line.priceCents, 0)).toBe(33580);
    expect(lines[0]).toMatchObject({ pieceId: "zara-blazer", title: "Zara Blazer estruturado", size: "M", priceCents: 12564 });
  });

  it("gera linhas de aluguel com prazo e preço do prazo", () => {
    const [line] = buildOrderLines([], [{ pieceId: "zara-blazer", size: "G", days: 14 }]);
    expect(line).toMatchObject({ kind: "rental", days: 14, size: "G", priceCents: 8725 });
  });

  it("ignora plano incompleto", () => {
    expect(buildOrderLines(fullPlan.slice(0, 3), [])).toEqual([]);
  });
});
