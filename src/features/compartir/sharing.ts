import { useCallback } from "react";
import { create } from "zustand";
import type { Session } from "@/domain/session";
import { useGame } from "@/game/store";
import { useRoutes, useTexts } from "@/i18n/client";
import { shareLink } from "@/lib/share";
import { recipeOnTable } from "./onTable";

interface Sharing {
  /** Si alguien cierra el aviso, no vuelve a aparecer solo en toda la visita. */
  isMuted: boolean;
  /** El último enlace, y cómo estaba la mesa al pedirlo: apenas algo cambia, el aviso se va. */
  sent: { url: string; isCopied: boolean; session: Session } | null;
}

export const useSharing = create<Sharing>(() => ({ isMuted: false, sent: null }));
export const closeNotice = () => useSharing.setState({ isMuted: true, sent: null });

/** Comparte lo que hay en la mesa. En la compu copia el enlace; en el celular abre el menú. */
export function useShare() {
  const routes = useRoutes();
  const { share: t } = useTexts();
  return useCallback(async () => {
    const recipe = recipeOnTable();
    if (!recipe) return;
    const { stop, session } = useGame.getState();
    stop();
    const url = window.location.origin + routes.invitacion(recipe);
    const result = await shareLink(url, t.message);
    if (result === "enviado") closeNotice();
    else if (result !== "nada") useSharing.setState({ sent: { url, isCopied: result === "copiado", session } });
  }, [routes, t]);
}

/** El enlace recién pedido, si la mesa sigue igual. */
function useSent() {
  const session = useGame((s) => s.session);
  const sent = useSharing((s) => s.sent);
  return sent?.session === session ? sent : null;
}

/**
 * Se ofrece una sola vez por mate, y en el mejor momento: recién terminado el primero.
 * Al cebar de nuevo se va solo. También aparece al tocar "Compartir", para contar cómo salió.
 */
export function useNotice() {
  const sent = useSent();
  const isMuted = useSharing((s) => s.isMuted);
  const isJustDrunk = useGame(
    ({ session, held }) => session.matesDrunk === 1 && session.liquid === 0 && held === null && !session.failure,
  );
  return { isOpen: sent !== null || (isJustDrunk && !isMuted), sent };
}
