import { afterEach, describe, expect, it, vi } from "vitest";
import { ServiceError } from "@/services/errors";
import { createLocalAuth } from "@/services/local/auth";
import { createLocalOrders } from "@/services/local/orders";
import { createLocalPayments } from "@/services/local/payments";
import { createShipping } from "@/services/local/shipping";
import { buildPixPayload, crc16 } from "@/services/pix";
import type { CreateOrderInput } from "@/services/types";

afterEach(() => vi.unstubAllGlobals());

describe("pix", () => {
  it("crc16 CCITT-FALSE bate com o vetor de referência", () => {
    expect(crc16("123456789")).toBe("29B1");
  });

  it("monta um BR Code com CRC válido", () => {
    const payload = buildPixPayload({
      key: "123e4567-e89b-12d3-a456-426614174000",
      merchantName: "Reveste",
      city: "Rio de Janeiro",
      amountCents: 33580,
      txid: "RV482913",
    });
    expect(payload.startsWith("000201")).toBe(true);
    expect(payload).toContain("BR.GOV.BCB.PIX");
    expect(payload).toContain("335.80");
    expect(crc16(payload.slice(0, -4))).toBe(payload.slice(-4));
  });
});

describe("auth local", () => {
  const signUp = { name: "Ana Souza", email: "ana@exemplo.com", password: "senha-forte-1" };

  it("cria conta, mantém sessão e sai", async () => {
    const auth = createLocalAuth();
    const user = await auth.signUp(signUp);
    expect(user).toMatchObject({ name: "Ana Souza", email: "ana@exemplo.com" });
    expect(await auth.getSession()).toEqual(user);
    await auth.signOut();
    expect(await auth.getSession()).toBeNull();
  });

  it("não guarda a senha em texto puro", async () => {
    await createLocalAuth().signUp(signUp);
    const stored = JSON.stringify(Object.entries(window.localStorage));
    expect(stored).not.toContain("senha-forte-1");
  });

  it("entra com a senha certa e recusa a errada com a mesma mensagem para e-mail desconhecido", async () => {
    const auth = createLocalAuth();
    await auth.signUp(signUp);
    await auth.signOut();
    const ok = await auth.signIn({ email: "ANA@exemplo.com", password: signUp.password });
    expect(ok.email).toBe("ana@exemplo.com");
    await auth.signOut();
    const wrong = await auth.signIn({ email: "ana@exemplo.com", password: "outra-senha" }).catch((error) => error);
    const unknown = await auth.signIn({ email: "ninguem@exemplo.com", password: "outra-senha" }).catch((error) => error);
    expect(wrong).toBeInstanceOf(ServiceError);
    expect(wrong).toMatchObject({ code: "invalid-credentials" });
    expect(unknown).toMatchObject({ code: "invalid-credentials" });
    expect(wrong.message).toBe(unknown.message);
  });

  it("recusa e-mail repetido", async () => {
    const auth = createLocalAuth();
    await auth.signUp(signUp);
    await expect(auth.signUp(signUp)).rejects.toMatchObject({ code: "email-in-use" });
  });

  it("valida as entradas", async () => {
    const auth = createLocalAuth();
    await expect(auth.signUp({ ...signUp, password: "123" })).rejects.toMatchObject({ code: "invalid-input" });
  });
});

describe("orders local", () => {
  const address = {
    cep: "22640100",
    street: "Avenida das Américas",
    number: "500",
    district: "Barra da Tijuca",
    city: "Rio de Janeiro",
    state: "RJ",
  };
  const input: CreateOrderInput = {
    userId: "u1",
    address,
    shipping: { cents: 0, days: 3, label: "Frete grátis" },
    payment: { method: "card", reference: "ref-1", last4: "4242" },
    lines: [
      { pieceId: "zara-blazer", title: "Zara Blazer estruturado", size: "M", kind: "plan", priceCents: 12564 },
      { pieceId: "zara-slip", title: "Zara Vestido slip de cetim", size: "M", kind: "plan", priceCents: 10764 },
      { pieceId: "ca-camisa", title: "C&A Camisa de linho", size: "P", kind: "plan", priceCents: 4556 },
      { pieceId: "renner-vestido", title: "Renner Vestido midi floral", size: "G", kind: "plan", priceCents: 5696 },
    ],
  };

  it("calcula os totais a partir das linhas e define a renovação do plano", async () => {
    const orders = createLocalOrders(() => new Date("2026-10-19T12:00:00Z"));
    const order = await orders.create(input);
    expect(order.subtotalCents).toBe(33580);
    expect(order.totalCents).toBe(33580);
    expect(order.kind).toBe("plan");
    expect(order.number).toMatch(/^RV-\d{6}$/);
    expect(order.renewsOn).toBe("2026-11-18");
    expect(order.status).toBe("confirmado");
  });

  it("soma o frete ao total e marca pedido misto", async () => {
    const orders = createLocalOrders(() => new Date("2026-10-19T12:00:00Z"));
    const order = await orders.create({
      ...input,
      shipping: { cents: 1490, days: 3, label: "Entrega" },
      lines: [
        ...input.lines.slice(0, 1),
        { pieceId: "farm-saia", title: "Farm Saia estampada", size: "M", kind: "rental", days: 7, priceCents: 5835 },
      ],
    });
    expect(order.kind).toBe("mixed");
    expect(order.totalCents).toBe(12564 + 5835 + 1490);
  });

  it("recusa pedido sem linhas", async () => {
    await expect(createLocalOrders().create({ ...input, lines: [] })).rejects.toMatchObject({ code: "invalid-input" });
  });

  it("lista só os pedidos da pessoa, do mais novo para o mais antigo", async () => {
    let now = new Date("2026-10-19T12:00:00Z");
    const orders = createLocalOrders(() => now);
    const first = await orders.create(input);
    now = new Date("2026-10-20T12:00:00Z");
    const second = await orders.create(input);
    await orders.create({ ...input, userId: "u2" });
    const list = await orders.list("u1");
    expect(list.map((o) => o.id)).toEqual([second.id, first.id]);
    expect(await orders.get("u2", first.id)).toBeNull();
    expect((await orders.get("u1", first.id))?.id).toBe(first.id);
  });

  it("agenda devolução em data futura e recusa data passada ou mal formatada", async () => {
    const orders = createLocalOrders(() => new Date("2026-10-19T12:00:00Z"));
    const order = await orders.create(input);
    const updated = await orders.scheduleReturn("u1", order.id, "2026-11-10");
    expect(updated.returnOn).toBe("2026-11-10");
    expect(updated.status).toBe("devolucao-agendada");
    await expect(orders.scheduleReturn("u1", order.id, "2026-10-01")).rejects.toMatchObject({ code: "invalid-input" });
    await expect(orders.scheduleReturn("u1", order.id, "amanhã")).rejects.toMatchObject({ code: "invalid-input" });
    await expect(orders.scheduleReturn("u1", "nao-existe", "2026-11-10")).rejects.toMatchObject({ code: "not-found" });
  });

  it("ignora dados corrompidos no armazenamento", async () => {
    window.localStorage.setItem("reveste:v1:orders", "{isso não é json");
    expect(await createLocalOrders().list("u1")).toEqual([]);
  });
});

describe("payments local", () => {
  const card = { holder: "ANA SOUZA", number: "4242 4242 4242 4242", expiry: "12/30", cvv: "123" };
  const payments = createLocalPayments({ delayMs: 0 });

  it("aprova cartão válido e devolve só os 4 últimos dígitos", async () => {
    const result = await payments.authorize({ method: "card", amountCents: 33580, card });
    expect(result).toMatchObject({ ok: true, method: "card", last4: "4242" });
    expect(JSON.stringify(result)).not.toContain("4242424242424242");
  });

  it("recusa o cartão de teste de recusa com mensagem clara", async () => {
    const result = await payments.authorize({
      method: "card",
      amountCents: 33580,
      card: { ...card, number: "4000 0000 0000 0002" },
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(/recus/i);
  });

  it("recusa cartão inválido sem chamar a operadora", async () => {
    const result = await payments.authorize({ method: "card", amountCents: 100, card: { ...card, cvv: "1" } });
    expect(result.ok).toBe(false);
  });

  it("gera código Pix com o valor do pedido", async () => {
    const result = await payments.authorize({ method: "pix", amountCents: 33580 });
    expect(result.ok).toBe(true);
    if (result.ok && result.method === "pix") {
      expect(result.pixCode).toContain("335.80");
      expect(crc16(result.pixCode.slice(0, -4))).toBe(result.pixCode.slice(-4));
    }
  });

  it("recusa valor zero ou negativo", async () => {
    expect((await payments.authorize({ method: "pix", amountCents: 0 })).ok).toBe(false);
  });
});

describe("shipping", () => {
  const shipping = createShipping();

  it("plano tem frete grátis; aluguel cobra base mais adicional por peça", async () => {
    expect((await shipping.quote("22640-100", "plan", 4)).cents).toBe(0);
    expect((await shipping.quote("22640100", "rental", 1)).cents).toBe(1490);
    expect((await shipping.quote("22640100", "rental", 3)).cents).toBe(2090);
  });

  it("prazo depende da região do CEP", async () => {
    const rio = await shipping.quote("22640100", "rental", 1);
    const norte = await shipping.quote("69000000", "rental", 1);
    expect(norte.days).toBeGreaterThan(rio.days);
  });

  it("consulta o ViaCEP e normaliza a resposta", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ logradouro: "Avenida das Américas", bairro: "Barra da Tijuca", localidade: "Rio de Janeiro", uf: "RJ" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    expect(await shipping.lookupCep("22640-100")).toEqual({
      street: "Avenida das Américas",
      district: "Barra da Tijuca",
      city: "Rio de Janeiro",
      state: "RJ",
    });
    expect(fetchMock.mock.calls[0][0]).toBe("https://viacep.com.br/ws/22640100/json/");
  });

  it("devolve null para CEP inexistente e não consulta CEP malformado", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ erro: true }) });
    vi.stubGlobal("fetch", fetchMock);
    expect(await shipping.lookupCep("00000000")).toBeNull();
    fetchMock.mockClear();
    expect(await shipping.lookupCep("123")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lança cep-unavailable quando a consulta falha", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("rede")));
    await expect(shipping.lookupCep("22640100")).rejects.toBeInstanceOf(ServiceError);
    await expect(shipping.lookupCep("22640100")).rejects.toMatchObject({ code: "cep-unavailable" });
  });
});
