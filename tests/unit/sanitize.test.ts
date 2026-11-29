import { describe, expect, it } from "vitest";
import { sanitizeCart, sanitizePlan } from "@/store/sanitize";

describe("sanitizeCart", () => {
  it("mantém linhas válidas", () => {
    const lines = [{ pieceId: "zara-blazer", size: "M", days: 14 }];
    expect(sanitizeCart(lines)).toEqual(lines);
  });

  it("descarta lixo sem lançar erro", () => {
    expect(sanitizeCart(null)).toEqual([]);
    expect(sanitizeCart("texto")).toEqual([]);
    expect(sanitizeCart({ pieceId: "zara-blazer" })).toEqual([]);
    expect(sanitizeCart([null, 3, "x", []])).toEqual([]);
  });

  it("descarta peça inexistente, tamanho que a peça não tem e prazo inválido", () => {
    expect(sanitizeCart([{ pieceId: "nao-existe", size: "M", days: 7 }])).toEqual([]);
    // ca-saia só existe em P, M e G
    expect(sanitizeCart([{ pieceId: "ca-saia", size: "PP", days: 7 }])).toEqual([]);
    expect(sanitizeCart([{ pieceId: "zara-blazer", size: "M", days: 10 }])).toEqual([]);
  });

  it("não repete a mesma peça", () => {
    const result = sanitizeCart([
      { pieceId: "zara-blazer", size: "M", days: 7 },
      { pieceId: "zara-blazer", size: "G", days: 30 },
    ]);
    expect(result).toEqual([{ pieceId: "zara-blazer", size: "M", days: 7 }]);
  });
});

describe("sanitizePlan", () => {
  it("mantém no máximo 4 peças distintas e válidas", () => {
    const raw = [
      { pieceId: "zara-blazer", size: "M" },
      { pieceId: "zara-blazer", size: "G" },
      { pieceId: "zara-slip", size: "M" },
      { pieceId: "ca-camisa", size: "P" },
      { pieceId: "renner-vestido", size: "G" },
      { pieceId: "farm-saia", size: "M" },
    ];
    const result = sanitizePlan(raw);
    expect(result.map((slot) => slot.pieceId)).toEqual([
      "zara-blazer",
      "zara-slip",
      "ca-camisa",
      "renner-vestido",
    ]);
  });

  it("descarta entradas inválidas", () => {
    expect(sanitizePlan(undefined)).toEqual([]);
    expect(sanitizePlan([{ pieceId: 5, size: "M" }])).toEqual([]);
    expect(sanitizePlan([{ pieceId: "zara-blazer", size: "XXL" }])).toEqual([]);
  });
});
