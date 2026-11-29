import { describe, expect, it } from "vitest";
import {
  addressSchema,
  brandContactSchema,
  cardSchema,
  expiryValid,
  loginSchema,
  luhnValid,
  onlyDigits,
  signUpSchema,
} from "@/lib/validation";

const today = new Date(2026, 9, 19); // 19/10/2026

describe("helpers", () => {
  it("onlyDigits remove tudo que não é número", () => {
    expect(onlyDigits("4242-4242 4242 4242")).toBe("4242424242424242");
    expect(onlyDigits("abc")).toBe("");
  });

  it("luhnValid confere o dígito verificador", () => {
    expect(luhnValid("4242424242424242")).toBe(true);
    expect(luhnValid("4242424242424241")).toBe(false);
    expect(luhnValid("")).toBe(false);
  });

  it("expiryValid aceita o mês atual e rejeita meses passados ou datas absurdas", () => {
    expect(expiryValid("10/26", today)).toBe(true);
    expect(expiryValid("01/27", today)).toBe(true);
    expect(expiryValid("09/26", today)).toBe(false);
    expect(expiryValid("13/26", today)).toBe(false);
    expect(expiryValid("00/26", today)).toBe(false);
    expect(expiryValid("1/26", today)).toBe(false);
    expect(expiryValid("10/47", today)).toBe(false);
    expect(expiryValid("", today)).toBe(false);
  });
});

describe("login e cadastro", () => {
  it("normaliza o e-mail (espaços e caixa)", () => {
    const result = loginSchema.safeParse({ email: "  Ana@Exemplo.COM ", password: "x" });
    expect(result.success && result.data.email).toBe("ana@exemplo.com");
  });

  it("explica o erro do e-mail em português", () => {
    const result = loginSchema.safeParse({ email: "ana@", password: "x" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].message).toMatch(/e-mail válido/i);
  });

  it("exige senha de 8 caracteres ou mais no cadastro", () => {
    const base = { name: "Ana Souza", email: "ana@exemplo.com" };
    expect(signUpSchema.safeParse({ ...base, password: "1234567" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...base, password: "12345678" }).success).toBe(true);
  });

  it("exige nome com 2 letras ou mais", () => {
    const result = signUpSchema.safeParse({ name: " A ", email: "a@b.co", password: "12345678" });
    expect(result.success).toBe(false);
  });
});

describe("endereço", () => {
  const valid = {
    cep: "22640-100",
    street: "Avenida das Américas",
    number: "500",
    complement: "",
    district: "Barra da Tijuca",
    city: "Rio de Janeiro",
    state: "rj",
  };

  it("normaliza CEP e UF", () => {
    const result = addressSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.cep).toBe("22640100");
      expect(result.data.state).toBe("RJ");
    }
  });

  it("rejeita CEP com menos de 8 números", () => {
    expect(addressSchema.safeParse({ ...valid, cep: "2264-10" }).success).toBe(false);
  });

  it("rejeita UF inválida", () => {
    expect(addressSchema.safeParse({ ...valid, state: "R1" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...valid, state: "RJX" }).success).toBe(false);
  });
});

describe("cartão", () => {
  const valid = { holder: "ANA SOUZA", number: "4242 4242 4242 4242", expiry: "12/30", cvv: "123" };

  it("aceita cartão válido e normaliza o número", () => {
    const result = cardSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.number).toBe("4242424242424242");
  });

  it.each([
    ["número com dígito errado", { number: "4242 4242 4242 4241" }],
    ["número curto", { number: "4242" }],
    ["CVV de 2 dígitos", { cvv: "12" }],
    ["CVV com letras", { cvv: "abc" }],
    ["nome vazio", { holder: " " }],
  ])("rejeita %s", (_label, patch) => {
    expect(cardSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });
});

describe("contato de marca", () => {
  const valid = {
    brandName: "Marca Exemplo",
    contactName: "Bia Lima",
    email: "bia@marca.com.br",
    phone: "",
    stockSize: "",
    message: "Temos estoque parado da última coleção e queremos conversar.",
  };

  it("aceita contato com telefone e faixa de estoque opcionais", () => {
    expect(brandContactSchema.safeParse(valid).success).toBe(true);
    expect(brandContactSchema.safeParse({ ...valid, phone: "(21) 99999-0000", stockSize: "ate-100" }).success).toBe(true);
  });

  it("rejeita mensagem curta e telefone inválido", () => {
    expect(brandContactSchema.safeParse({ ...valid, message: "oi" }).success).toBe(false);
    expect(brandContactSchema.safeParse({ ...valid, phone: "123" }).success).toBe(false);
  });
});
