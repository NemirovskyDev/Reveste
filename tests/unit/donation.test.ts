import { describe, expect, it } from "vitest";
import { donationReward } from "@/lib/donation";
import { summarizeBag, buildOrderLines } from "@/lib/orderLines";
import { buyoutCents } from "@/lib/pricing";
import { getPiece } from "@/data/catalog";
import { donationSchema } from "@/lib/validation";

describe("donationReward", () => {
  it("sem peças ou com menos de 3 não dá desconto", () => {
    expect(donationReward({})).toMatchObject({ total: 0, discounts: [], toNext: 3 });
    expect(donationReward({ basica: 2 })).toMatchObject({ total: 2, discounts: [], remainder: 2, toNext: 1 });
  });

  it("3 peças básicas rendem 15% e 3 de festa rendem 50%", () => {
    expect(donationReward({ basica: 3 }).discounts).toEqual([15]);
    expect(donationReward({ elegante: 3 }).discounts).toEqual([50]);
  });

  it("agrupa as peças mais valiosas primeiro e arredonda a média para múltiplos de 5", () => {
    // 50, 50, 25 -> média 41,7 -> 40; sobra 15, 15, 15 -> 15
    expect(donationReward({ elegante: 2, casual: 1, basica: 3 }).discounts).toEqual([40, 15]);
  });

  it("campo vazio (NaN) ou negativo conta como zero", () => {
    expect(donationReward({ basica: Number.NaN, casual: -4 }).total).toBe(0);
  });
});

describe("donationSchema", () => {
  const valid = {
    name: "Ana Souza",
    email: "ana@exemplo.com",
    phone: "",
    city: "Rio de Janeiro",
    state: "rj",
    counts: { basica: 0, casual: 3, marca: 0, elegante: 0 },
    delivery: "envio",
    message: "",
    conditionOk: true,
    consent: true,
  };

  it("aceita um cadastro completo", () => {
    expect(donationSchema.safeParse(valid).success).toBe(true);
  });

  it("exige pelo menos 1 peça, a confirmação do estado e o consentimento", () => {
    expect(donationSchema.safeParse({ ...valid, counts: { basica: 0, casual: 0, marca: 0, elegante: 0 } }).success).toBe(false);
    expect(donationSchema.safeParse({ ...valid, conditionOk: false }).success).toBe(false);
    expect(donationSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });
});

describe("compra avulsa na sacola", () => {
  const piece = getPiece("zara-blazer");
  const size = piece.sizes[0];

  it("soma o preço de compra à parte do aluguel e gera linha do tipo purchase", () => {
    const cart = [
      { pieceId: piece.id, size, days: 7 as const, buy: true },
      { pieceId: "ca-camisa", size: getPiece("ca-camisa").sizes[0], days: 14 as const },
    ];
    const summary = summarizeBag([], cart);
    expect(summary.purchaseCount).toBe(1);
    expect(summary.rentalCount).toBe(1);
    expect(summary.purchasesCents).toBe(buyoutCents(piece, 0));
    expect(summary.subtotalCents).toBe(summary.purchasesCents + summary.rentalsCents);
    expect(buildOrderLines([], cart).map((line) => line.kind)).toEqual(["purchase", "rental"]);
  });
});
