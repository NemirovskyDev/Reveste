import { describe, expect, it } from "vitest";
import { darken, hexToRgb, lighten, mix, rgbToHex } from "@/lib/color";

describe("color", () => {
  it("converte hex em rgb e de volta", () => {
    expect(hexToRgb("#3b3a42")).toEqual({ r: 59, g: 58, b: 66 });
    expect(rgbToHex({ r: 59, g: 58, b: 66 })).toBe("#3b3a42");
  });

  it("mistura entre duas cores", () => {
    expect(mix("#000000", "#ffffff", 0)).toBe("#000000");
    expect(mix("#000000", "#ffffff", 1)).toBe("#ffffff");
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  });

  it("clareia e escurece", () => {
    expect(lighten("#000000", 1)).toBe("#ffffff");
    expect(darken("#ffffff", 1)).toBe("#000000");
  });

  it("limita a quantidade entre 0 e 1", () => {
    expect(mix("#000000", "#ffffff", 5)).toBe("#ffffff");
    expect(mix("#000000", "#ffffff", -5)).toBe("#000000");
  });

  it("rejeita cores fora do formato #rrggbb", () => {
    expect(() => hexToRgb("azul")).toThrow();
    expect(() => hexToRgb("#fff")).toThrow();
  });
});
