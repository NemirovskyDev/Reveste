import { describe, expect, it } from "vitest";
import { getPiece } from "@/data/catalog";
import { damageCents, lateFeePerDay } from "@/lib/pricing";
import { BRAND_FORM_FIELDS, BRAND_PITCH } from "@/content/brands";
import type { Company } from "@/content/company";
import { FAQ, type FaqCategory } from "@/content/faq";
import { buildLegal, PRIVACY, TERMS, type LegalDocument } from "@/content/legal";
import { RULES_TABLE, SUBSCRIPTION_RULES } from "@/content/rules";

const FORBIDDEN = [/demonstra/i, /acadêm/i, /lorem/i, /\bTODO\b/, /\[/, /undefined/, /\bnull\b/];

const legalTexts = (doc: LegalDocument) => doc.sections.flatMap((s) => [s.title, ...s.paragraphs]);

const allTexts: string[] = [
  ...FAQ.flatMap((f) => [f.question, f.answer]),
  ...legalTexts(TERMS),
  ...legalTexts(PRIVACY),
  ...RULES_TABLE.flatMap((r) => [r.situation, r.how, r.example]),
  ...SUBSCRIPTION_RULES,
  BRAND_PITCH.title,
  BRAND_PITCH.subtitle,
  ...BRAND_PITCH.benefits.flatMap((b) => [b.title, b.text]),
  ...BRAND_PITCH.steps.flatMap((s) => [s.title, s.text]),
  ...BRAND_FORM_FIELDS.flatMap((f) => [f.label, f.placeholder ?? ""]),
];

const nbspToSpace = (text: string) => text.replace(/\s/g, " ");

describe("conteúdo", () => {
  it("tem ids únicos", () => {
    const unique = (ids: string[]) => expect(new Set(ids).size).toBe(ids.length);
    unique(FAQ.map((f) => f.id));
    unique(TERMS.sections.map((s) => s.id));
    unique(PRIVACY.sections.map((s) => s.id));
    unique(RULES_TABLE.map((r) => r.id));
  });

  it("não tem respostas nem parágrafos vazios", () => {
    for (const f of FAQ) {
      expect(f.question.trim()).not.toBe("");
      expect(f.answer.trim()).not.toBe("");
    }
    for (const s of [...TERMS.sections, ...PRIVACY.sections]) {
      expect(s.paragraphs.length).toBeGreaterThan(0);
      for (const p of s.paragraphs) expect(p.trim()).not.toBe("");
    }
  });

  it("não contém termos proibidos", () => {
    for (const text of allTexts) for (const re of FORBIDDEN) expect(text).not.toMatch(re);
  });

  it("tem de 20 a 30 perguntas e 3 ou mais por categoria", () => {
    expect(FAQ.length).toBeGreaterThanOrEqual(20);
    expect(FAQ.length).toBeLessThanOrEqual(30);
    const cats: FaqCategory[] = ["assinatura", "aluguel", "devolucao", "pagamento", "marcas"];
    for (const c of cats) expect(FAQ.filter((f) => f.category === c).length).toBeGreaterThanOrEqual(3);
  });

  it("exemplos das regras batem com pricing (zara-blazer)", () => {
    const piece = getPiece("zara-blazer");
    expect(lateFeePerDay(piece)).toBe(698);
    expect(damageCents(piece, "leve")).toBe(5235);
    expect(damageCents(piece, "grave")).toBe(22336);
    const byId = Object.fromEntries(RULES_TABLE.map((r) => [r.id, nbspToSpace(r.example)]));
    expect(byId.atraso).toContain("R$ 6,98");
    expect(byId["dano-leve"]).toContain("R$ 52,35");
    expect(byId["dano-grave"]).toContain("R$ 223,36");
    expect(byId.perda).toContain("R$ 349,00");
  });

  it("texto legal funciona sem dados da empresa e com eles", () => {
    const empty: Company = {
      tradeName: "Reveste",
      legalName: null,
      cnpj: null,
      address: null,
      contactEmail: null,
      privacyEmail: null,
      supportHours: "segunda a sexta",
    };
    const full: Company = {
      ...empty,
      legalName: "Reveste Moda Ltda",
      cnpj: "00.000.000/0001-00",
      address: "Rua Exemplo, 1",
      contactEmail: "oi@exemplo.com",
      privacyEmail: "dpo@exemplo.com",
    };
    for (const c of [empty, full]) {
      const { TERMS: t, PRIVACY: p } = buildLegal(c);
      for (const text of [...legalTexts(t), ...legalTexts(p)]) expect(text).not.toMatch(/null|undefined/);
    }
    expect(legalTexts(buildLegal(empty).TERMS).join(" ")).not.toContain("CNPJ");
    expect(legalTexts(buildLegal(full).TERMS).join(" ")).toContain("oi@exemplo.com");
  });
});
