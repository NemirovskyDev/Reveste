"use client";

import { useMediaQuery } from "./useMediaQuery";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/** Tela estreita ou de toque: nelas as seções presas à rolagem (sticky) viram blocos normais. */
export const COMPACT_QUERY = "(max-width: 1023px), (pointer: coarse)";

/**
 * `true` quando a seção deve abrir a versão estática: movimento desligado (sistema ou site) ou celular/tablet.
 * Seção presa à rolagem no toque pesa na rolagem e briga com a barra de endereço do navegador.
 * No servidor e na hidratação é `false`, como `useMediaQuery` (a troca acontece logo depois de hidratar).
 */
export function useCompactScroll(): boolean {
  const reduced = usePrefersReducedMotion();
  const compact = useMediaQuery(COMPACT_QUERY);
  return reduced || compact;
}
