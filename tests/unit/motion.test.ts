import { afterEach, describe, expect, it, vi } from "vitest";
import { readMotionOff, readOsReducedMotion, readUserMotionOff, setUserMotionOff } from "@/lib/motion";

function mockSystemMotion(reduce: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: reduce,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  delete document.documentElement.dataset.motion;
});

describe("preferência de movimento", () => {
  it("começa ligada quando nem o sistema nem o site pedem menos movimento", () => {
    mockSystemMotion(false);
    expect(readMotionOff()).toBe(false);
  });

  it("fica desligada quando o sistema pede menos movimento", () => {
    mockSystemMotion(true);
    expect(readOsReducedMotion()).toBe(true);
    expect(readMotionOff()).toBe(true);
  });

  it("desligar pelo site guarda a escolha, marca o <html> e dispara o evento", () => {
    mockSystemMotion(false);
    const listener = vi.fn();
    window.addEventListener("reveste:motion-change", listener);

    setUserMotionOff(true);
    expect(readUserMotionOff()).toBe(true);
    expect(readMotionOff()).toBe(true);
    expect(document.documentElement.dataset.motion).toBe("off");
    expect(listener).toHaveBeenCalledTimes(1);

    setUserMotionOff(false);
    expect(readUserMotionOff()).toBe(false);
    expect(readMotionOff()).toBe(false);
    expect(document.documentElement.dataset.motion).toBeUndefined();
    expect(listener).toHaveBeenCalledTimes(2);

    window.removeEventListener("reveste:motion-change", listener);
  });

  it("ligar pelo site não vence o pedido do sistema", () => {
    mockSystemMotion(true);
    setUserMotionOff(false);
    expect(readMotionOff()).toBe(true);
  });
});
