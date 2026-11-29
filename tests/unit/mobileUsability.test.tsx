import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TextField } from "@/components/ui/Field";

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
