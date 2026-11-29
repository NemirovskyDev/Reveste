import { describe, expect, it } from "vitest";
import { formatCardNumber, formatCep, formatDateLong, formatExpiry, formatMoney, plural } from "@/lib/format";

describe("format", () => {
  it("formata centavos como real", () => {
    expect(formatMoney(33580).replace(/\s/g, " ")).toBe("R$ 335,80");
    expect(formatMoney(0).replace(/\s/g, " ")).toBe("R$ 0,00");
    expect(formatMoney(123456789).replace(/\s/g, " ")).toBe("R$ 1.234.567,89");
  });

  it("formata datas em português sem deslocar o dia por fuso", () => {
    expect(formatDateLong("2026-11-18")).toBe("18 de novembro de 2026");
    expect(formatDateLong("2026-11-18T23:59:00Z")).toBe("18 de novembro de 2026");
    expect(formatDateLong("data inválida")).toBe("");
  });

  it("formata CEP, cartão e validade enquanto a pessoa digita", () => {
    expect(formatCep("22640100")).toBe("22640-100");
    expect(formatCep("2264")).toBe("2264");
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("4242 42a")).toBe("4242 42");
    expect(formatExpiry("1230")).toBe("12/30");
    expect(formatExpiry("1")).toBe("1");
  });

  it("escolhe singular ou plural", () => {
    expect(plural(1, "peça", "peças")).toBe("peça");
    expect(plural(0, "peça", "peças")).toBe("peças");
    expect(plural(4, "peça", "peças")).toBe("peças");
  });
});
