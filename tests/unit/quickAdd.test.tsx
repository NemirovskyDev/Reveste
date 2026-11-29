import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { QuickAddButton } from "@/components/piece/QuickAddButton";
import { getPiece } from "@/data/catalog";
import { usePlan } from "@/store/plan";

const blazer = getPiece("zara-blazer");

beforeEach(() => {
  usePlan.setState({ slots: [] });
});

describe("QuickAddButton", () => {
  it("adiciona a peça ao plano com o tamanho do meio da grade e avisa o resultado", async () => {
    render(<QuickAddButton piece={blazer} />);
    const button = screen.getByRole("button", { name: /Adicionar .* ao plano/ });
    expect(button).toHaveAttribute("aria-pressed", "false");

    await userEvent.click(button);

    expect(usePlan.getState().slots).toEqual([{ pieceId: blazer.id, size: blazer.sizes[Math.floor((blazer.sizes.length - 1) / 2)] }]);
    expect(screen.getByRole("button", { name: /Tirar .* do plano/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("1 de 4 peças");
  });

  it("tira a peça do plano no segundo clique", async () => {
    render(<QuickAddButton piece={blazer} />);
    await userEvent.click(screen.getByRole("button"));
    await userEvent.click(screen.getByRole("button"));
    expect(usePlan.getState().slots).toEqual([]);
    expect(screen.getByRole("status")).toHaveTextContent("saiu do plano");
  });

  it("com o plano cheio não adiciona e explica", async () => {
    usePlan.setState({
      slots: ["ca-camisa", "ca-jaqueta", "ca-saia", "renner-vestido"].map((pieceId) => ({ pieceId, size: "M" as const })),
    });
    render(<QuickAddButton piece={blazer} />);
    const button = screen.getByRole("button", { name: "Plano cheio" });
    expect(button).toHaveAttribute("aria-disabled", "true");

    await userEvent.click(button);

    expect(usePlan.getState().slots).toHaveLength(4);
    expect(screen.getByRole("status")).toHaveTextContent("já tem 4 peças");
  });
});
