import { describe, expect, it } from "vitest";
import { rangeText, recommendSize } from "@/lib/sizeGuide";

describe("recommendSize", () => {
  it("sem medidas ou com medida fora da faixa devolve null", () => {
    expect(recommendSize("feminino", {})).toBeNull();
    expect(recommendSize("feminino", { chest: 10 })).toBeNull();
    expect(recommendSize("feminino", { chest: Number.NaN })).toBeNull();
  });

  it("acha o tamanho de uma medida só", () => {
    expect(recommendSize("feminino", { chest: 84 })).toEqual({ size: "PP" });
    expect(recommendSize("feminino", { chest: 85 })).toEqual({ size: "P" });
    expect(recommendSize("masculino", { waist: 90 })).toEqual({ size: "G" });
  });

  it("com medidas em tamanhos diferentes fica com o maior", () => {
    expect(recommendSize("feminino", { chest: 86, waist: 64, hip: 104 })).toEqual({ size: "G" });
  });

  it("acima do GG avisa que a tabela não cobre", () => {
    expect(recommendSize("feminino", { hip: 130 })).toEqual({ size: null, reason: "above" });
  });
});

describe("rangeText", () => {
  it("mostra faixas contínuas", () => {
    expect(rangeText("feminino", "chest", "PP")).toBe("até 84");
    expect(rangeText("feminino", "chest", "P")).toBe("85–88");
  });
});
