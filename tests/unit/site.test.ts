import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/site";

describe("safeNextPath", () => {
  it("aceita caminhos internos", () => {
    expect(safeNextPath("/checkout")).toBe("/checkout");
    expect(safeNextPath("/pedido/abc?x=1")).toBe("/pedido/abc?x=1");
    expect(safeNextPath("/%09/x")).toBe("/%09/x"); // codificado é só um caminho estranho, não escapa do site
  });

  it.each([
    ["https://outro-site.com"],
    ["//outro-site.com"],
    ["/\\outro-site.com"],
    ["javascript:alert(1)"],
    ["/\t/evil.com"],
    ["/\n/evil.com"],
    ["/\r/evil.com"],
    ["/\u0000/evil.com"],
    [""],
  ])("recusa destino externo ou malformado: %s", (value) => {
    expect(safeNextPath(value, "/conta")).toBe("/conta");
  });

  it("usa o padrão quando não há destino", () => {
    expect(safeNextPath(null)).toBe("/conta");
    expect(safeNextPath(undefined, "/")).toBe("/");
  });
});
