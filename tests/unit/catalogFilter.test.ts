import { describe, expect, it } from "vitest";
import { CATALOG } from "@/data/catalog";
import { filterPieces, parseFilters, serializeFilters } from "@/lib/catalogFilter";

describe("parseFilters", () => {
  it("lê filtros válidos da URL", () => {
    const filters = parseFilters(new URLSearchParams("linha=premium&marca=zara&tipo=dress&tamanho=M&ordem=menor-preco"));
    expect(filters).toEqual({ tier: "premium", brand: "zara", type: "dress", size: "M", sort: "menor-preco" });
  });

  it("ignora valores inválidos e usa o padrão", () => {
    const filters = parseFilters(new URLSearchParams("linha=ouro&marca=inexistente&tipo=capa&tamanho=XXL&ordem=aleatorio"));
    expect(filters).toEqual({ sort: "relevancia" });
  });

  it("aceita objeto de searchParams do Next", () => {
    expect(parseFilters({ linha: "essencial" })).toEqual({ tier: "essencial", sort: "relevancia" });
  });
});

describe("serializeFilters", () => {
  it("omite o que é padrão", () => {
    expect(serializeFilters({ sort: "relevancia" })).toBe("");
    expect(serializeFilters({ tier: "premium", sort: "nome" })).toBe("linha=premium&ordem=nome");
  });

  it("ida e volta mantém os filtros", () => {
    const original = { tier: "essencial", brand: "renner", size: "G", sort: "maior-preco" } as const;
    expect(parseFilters(new URLSearchParams(serializeFilters(original)))).toEqual(original);
  });
});

describe("filterPieces", () => {
  it("sem filtros devolve tudo, na ordem do catálogo", () => {
    expect(filterPieces(CATALOG, { sort: "relevancia" }).map((p) => p.id)).toEqual(CATALOG.map((p) => p.id));
  });

  it("filtra por linha, marca, tipo e tamanho ao mesmo tempo", () => {
    const result = filterPieces(CATALOG, { tier: "premium", brand: "zara", type: "dress", size: "P", sort: "relevancia" });
    expect(result.map((p) => p.id)).toEqual(["zara-slip"]);
  });

  it("respeita os tamanhos que a peça realmente tem", () => {
    // ca-saia só existe em P, M e G
    expect(filterPieces(CATALOG, { size: "PP", sort: "relevancia" }).some((p) => p.id === "ca-saia")).toBe(false);
    expect(filterPieces(CATALOG, { size: "M", sort: "relevancia" }).some((p) => p.id === "ca-saia")).toBe(true);
  });

  it("ordena por preço e por nome sem alterar a lista original", () => {
    const original = CATALOG.map((p) => p.id);
    const asc = filterPieces(CATALOG, { sort: "menor-preco" });
    const desc = filterPieces(CATALOG, { sort: "maior-preco" });
    expect(asc[0].valueCents).toBeLessThanOrEqual(asc[1].valueCents);
    expect(desc[0].valueCents).toBeGreaterThanOrEqual(desc[1].valueCents);
    expect(CATALOG.map((p) => p.id)).toEqual(original);
    const byName = filterPieces(CATALOG, { sort: "nome" });
    expect(byName.map((p) => p.name)).toEqual([...byName.map((p) => p.name)].sort((a, b) => a.localeCompare(b, "pt-BR")));
  });

  it("devolve lista vazia quando nada combina", () => {
    expect(filterPieces(CATALOG, { tier: "essencial", brand: "zara", sort: "relevancia" })).toEqual([]);
  });
});
