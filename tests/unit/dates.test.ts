import { describe, expect, it } from "vitest";
import { addDaysIso, isoDateInSaoPaulo } from "@/lib/dates";
import { formatDateLong } from "@/lib/format";

describe("isoDateInSaoPaulo", () => {
  it("usa o dia de Brasília, não o de UTC", () => {
    // 01:30 UTC já é 22:30 do dia anterior em Brasília (UTC-3)
    expect(isoDateInSaoPaulo(new Date("2026-10-20T01:30:00Z"))).toBe("2026-10-19");
    expect(isoDateInSaoPaulo(new Date("2026-10-19T12:00:00Z"))).toBe("2026-10-19");
    expect(isoDateInSaoPaulo(new Date("2026-10-20T03:00:00Z"))).toBe("2026-10-20");
  });
});

describe("addDaysIso", () => {
  it("soma dias a uma data AAAA-MM-DD, inclusive virando o mês e o ano", () => {
    expect(addDaysIso("2026-10-19", 30)).toBe("2026-11-18");
    expect(addDaysIso("2026-12-20", 30)).toBe("2027-01-19");
    expect(addDaysIso("2026-02-28", 1)).toBe("2026-03-01");
  });
});

describe("formatDateLong com fuso", () => {
  it("timestamp completo mostra o dia de Brasília", () => {
    expect(formatDateLong("2026-10-20T01:30:00Z")).toBe("19 de outubro de 2026");
  });

  it("data sem hora não muda de dia", () => {
    expect(formatDateLong("2026-10-20")).toBe("20 de outubro de 2026");
  });
});
