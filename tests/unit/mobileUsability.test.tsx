import { render, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TextField } from "@/components/ui/Field";
import { setUserMotionOff } from "@/lib/motion";
import { COMPACT_QUERY, useCompactScroll } from "@/lib/useCompactScroll";

/** `matchMedia` falso: cada consulta responde conforme o mapa; o que não está nele vale `false`. */
function mockMedia(matches: Record<string, boolean>) {
  window.matchMedia = vi.fn((query: string) => ({
    matches: matches[query] ?? false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  setUserMotionOff(false);
});

describe("useCompactScroll", () => {
  it("é falso em tela larga com mouse e animações ligadas", () => {
    mockMedia({});
    expect(renderHook(() => useCompactScroll()).result.current).toBe(false);
  });

  it("é verdadeiro em tela estreita ou de toque", () => {
    mockMedia({ [COMPACT_QUERY]: true });
    expect(renderHook(() => useCompactScroll()).result.current).toBe(true);
  });

  it("continua verdadeiro quando o site desligou as animações, mesmo no desktop", () => {
    mockMedia({});
    setUserMotionOff(true);
    expect(renderHook(() => useCompactScroll()).result.current).toBe(true);
  });
});

describe("TextField no celular", () => {
  it("campo de e-mail desliga maiúscula automática e corretor", () => {
    render(<TextField label="E-mail" type="email" />);
    const input = screen.getByLabelText("E-mail");
    expect(input).toHaveAttribute("autocapitalize", "none");
    expect(input).toHaveAttribute("autocorrect", "off");
    expect(input).toHaveAttribute("spellcheck", "false");
  });

  it("campo comum não ganha esses atributos", () => {
    render(<TextField label="Cidade" />);
    const input = screen.getByLabelText("Cidade");
    expect(input).not.toHaveAttribute("autocapitalize");
    expect(input).not.toHaveAttribute("autocorrect");
  });

  it("o que a tela pede explicitamente prevalece", () => {
    render(<TextField label="UF" type="email" autoCapitalize="characters" />);
    expect(screen.getByLabelText("UF")).toHaveAttribute("autocapitalize", "characters");
  });
});
