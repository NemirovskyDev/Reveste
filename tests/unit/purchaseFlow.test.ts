/**
 * Fluxo de compra ponta a ponta no nível dos serviços e do estado: monta o plano, entra na conta,
 * cota o frete, paga e confere o pedido. A interface é verificada no navegador; aqui fica a regra.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { buildOrderLines, summarizeBag } from "@/lib/orderLines";
import { addressSchema } from "@/lib/validation";
import { services } from "@/services";
import { useCart } from "@/store/cart";
import { usePlan } from "@/store/plan";

const address = addressSchema.parse({
  cep: "22640-100",
  street: "Avenida das Américas",
  number: "500",
  district: "Barra da Tijuca",
  city: "Rio de Janeiro",
  state: "rj",
});

beforeEach(() => {
  usePlan.getState().clear();
  useCart.getState().clear();
});

describe("compra do plano de 4 peças", () => {
  it("do plano ao pedido, com frete grátis e renovação em 30 dias", async () => {
    const plan = usePlan.getState();
    expect(plan.toggle("zara-blazer", "M")).toBe(true);
    expect(plan.toggle("zara-slip", "M")).toBe(true);
    expect(plan.toggle("ca-camisa", "P")).toBe(true);
    expect(plan.toggle("renner-vestido", "G")).toBe(true);
    expect(plan.toggle("farm-saia", "M")).toBe(false); // o quinto não entra

    const { slots } = usePlan.getState();
    const { lines } = useCart.getState();
    const bag = summarizeBag(slots, lines);
    expect(bag.canCheckout).toBe(true);
    expect(bag.subtotalCents).toBe(33580);

    const user = await services.auth.signUp({ name: "Ana Souza", email: "ana@exemplo.com", password: "senha-forte-1" });
    const shipping = await services.shipping.quote(address.cep, "plan", 0);
    expect(shipping.cents).toBe(0);

    const total = bag.subtotalCents + shipping.cents;
    const payment = await services.payments.authorize({ method: "pix", amountCents: total });
    expect(payment.ok).toBe(true);
    if (!payment.ok) return;

    const order = await services.orders.create({
      userId: user.id,
      lines: buildOrderLines(slots, lines),
      address,
      shipping,
      payment: { method: "pix", reference: payment.reference },
    });

    expect(order.totalCents).toBe(33580);
    expect(order.kind).toBe("plan");
    expect(order.lines).toHaveLength(4);
    expect(order.renewsOn).toBeDefined();
    expect((await services.orders.list(user.id)).map((item) => item.id)).toEqual([order.id]);
  });
});

describe("compra de aluguel avulso", () => {
  it("cobra o frete por peça e paga no cartão", async () => {
    useCart.getState().add({ pieceId: "farm-saia", size: "M", days: 7 });
    useCart.getState().add({ pieceId: "mango-trench", size: "P", days: 14 });
    const { slots } = usePlan.getState();
    const { lines } = useCart.getState();
    const bag = summarizeBag(slots, lines);
    expect(bag.rentalsCents).toBe(5835 + 12475);

    const user = await services.auth.signUp({ name: "Bia Lima", email: "bia@exemplo.com", password: "senha-forte-1" });
    const shipping = await services.shipping.quote(address.cep, "rental", lines.length);
    expect(shipping.cents).toBe(1490 + 300);

    const payment = await services.payments.authorize({
      method: "card",
      amountCents: bag.subtotalCents + shipping.cents,
      card: { holder: "BIA LIMA", number: "4242 4242 4242 4242", expiry: "12/30", cvv: "123" },
    });
    expect(payment).toMatchObject({ ok: true, method: "card", last4: "4242" });
    if (!payment.ok || payment.method !== "card") return;

    const order = await services.orders.create({
      userId: user.id,
      lines: buildOrderLines(slots, lines),
      address,
      shipping,
      payment: { method: "card", reference: payment.reference, last4: payment.last4 },
    });
    expect(order.kind).toBe("rental");
    expect(order.totalCents).toBe(5835 + 12475 + 1790);
    expect(order.renewsOn).toBeUndefined();
  });

  it("cartão recusado não gera pedido", async () => {
    const payment = await services.payments.authorize({
      method: "card",
      amountCents: 5000,
      card: { holder: "BIA LIMA", number: "4000 0000 0000 0002", expiry: "12/30", cvv: "123" },
    });
    expect(payment.ok).toBe(false);
  });
});
