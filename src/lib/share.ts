import { useSyncExternalStore } from "react";

/** En el celular se abre el menú de compartir; en la compu el enlace se copia. */
const hasShareMenu = () => matchMedia("(pointer: coarse)").matches && "share" in navigator;

export const useHasShareMenu = () =>
  useSyncExternalStore(
    () => () => {},
    hasShareMenu,
    () => false,
  );

/** `a-mano`: no se pudo, y hay que mostrar el enlace. `nada`: la persona cerró el menú. */
export type Shared = "enviado" | "copiado" | "a-mano" | "nada";

/** Hay que llamarla directo desde un toque: si pasa tiempo en el medio, el navegador no la deja. */
export async function shareLink(url: string, text: string): Promise<Shared> {
  try {
    if (hasShareMenu()) {
      await navigator.share({ text, url });
      return "enviado";
    }
    await navigator.clipboard.writeText(url);
    return "copiado";
  } catch (error) {
    return error instanceof DOMException && error.name === "AbortError" ? "nada" : "a-mano";
  }
}
