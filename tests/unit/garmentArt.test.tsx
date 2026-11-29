import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GarmentArt } from "@/components/garments/GarmentArt";
import { CATALOG } from "@/data/catalog";
import { GARMENT_SHAPES, type GarmentType } from "@/data/garments";

const TYPES = Object.keys(GARMENT_SHAPES) as GarmentType[];

describe("GarmentArt", () => {
  it.each(TYPES)("renderiza %s com e sem cabide", (type) => {
    for (const withHanger of [false, true]) {
      const { container, unmount } = render(<GarmentArt type={type} color="#9CC3AE" withHanger={withHanger} />);
      expect(container.querySelector("svg path")).not.toBeNull();
      unmount();
    }
  });

  it("renderiza todas as cores do catálogo sem erro", () => {
    for (const piece of CATALOG) {
      const { unmount } = render(<GarmentArt type={piece.type} color={piece.color} />);
      unmount();
    }
  });

  it("com title vira imagem com nome acessível", () => {
    render(<GarmentArt type="shirt" color="#9CC3AE" title="Camisa de linho" />);
    expect(screen.getByRole("img", { name: "Camisa de linho" })).toBeInTheDocument();
  });

  it("sem title é decorativa", () => {
    const { container } = render(<GarmentArt type="coat" color="#EBD48C" />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("duas instâncias na mesma página não repetem ids", () => {
    const { container } = render(
      <>
        <GarmentArt type="dress" color="#F0B48A" title="A" />
        <GarmentArt type="dress" color="#F0B48A" title="B" />
      </>,
    );
    const ids = Array.from(container.querySelectorAll("[id]")).map((el) => el.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("rejeita cor fora do formato #rrggbb", () => {
    expect(() => render(<GarmentArt type="skirt" color="verde" />)).toThrow();
  });
});
