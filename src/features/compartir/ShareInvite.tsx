"use client";

import { useDialog } from "@/features/cuenta/dialog";
import { create } from "zustand";
import { useGame } from "@/game/store";
import { useTexts } from "@/i18n/client";
import { useHasShareMenu } from "@/lib/share";
import { recipeOnTable } from "./onTable";
import { useInvitation } from "./useInvitation";

/** Si alguien lo cierra, no vuelve a aparecer en toda la visita. */
const useMuted = create(() => ({ isMuted: false }));

/**
 * Se pregunta una sola vez por mate, y en el mejor momento: recién terminado el primero.
 * Al cebar de nuevo se va solo.
 */
export function useIsAsking() {
  const isMuted = useMuted((s) => s.isMuted);
  const isJustDrunk = useGame(
    ({ session, held }) => session.matesDrunk === 1 && session.liquid === 0 && held === null && !session.failure,
  );
  return isJustDrunk && !isMuted;
}

/** Avisito sobre la mesa: invita a compartir sin tapar el mate ni frenar el juego. */
export function ShareInvite({ onClose }: { onClose: () => void }) {
  const { share: t, site } = useTexts();
  const hasShareMenu = useHasShareMenu();
  const open = useDialog((s) => s.open);
  const { send, result, url } = useInvitation();

  const share = () => {
    const recipe = recipeOnTable();
    if (recipe) void send(recipe);
  };
  const byMail = () => {
    const recipe = recipeOnTable();
    if (recipe) open({ kind: "compartir", recipe, byMail: true });
  };
  return (
    <aside
      aria-label={t.open}
      className="aviso pointer-events-auto absolute inset-x-0 bottom-full z-10 mb-2 flex items-start gap-2.5 rounded-2xl bg-crema p-2.5 pl-3 text-noche shadow-[0_0.5rem_1.5rem_rgb(29_18_12/0.35)] landscape:fixed landscape:inset-x-auto landscape:bottom-7 landscape:left-7 landscape:mb-0 landscape:w-96 short:bottom-3 short:left-3 short:w-[46vw] short:py-2"
    >
      <LittleMate />
      <div className="min-w-0 flex-1 pt-0.5">
        <p role="status" className="text-lg leading-tight font-bold short:text-base">
          {result === "copiado" ? t.copied : result === "a-mano" ? t.byHand : t.ask}
        </p>
        {result === "a-mano" && <p className="mt-1 text-sm leading-snug break-all select-all">{url}</p>}
        <div className="mt-2 flex gap-2 whitespace-nowrap short:mt-1">
          <button
            type="button"
            onClick={share}
            className="min-h-11 rounded-xl bg-noche px-3.5 font-bold text-crema transition-colors hover:bg-noche/85"
          >
            {hasShareMenu ? t.linkPhone : t.link}
          </button>
          <button
            type="button"
            onClick={byMail}
            className="min-h-11 rounded-xl px-3 font-medium underline decoration-noche/40 underline-offset-4 hover:bg-noche/10"
          >
            {t.byMail}
          </button>
        </div>
      </div>
      <button
        type="button"
        aria-label={site.close}
        onClick={() => {
          useMuted.setState({ isMuted: true });
          onClose();
        }}
        className="-mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-xl hover:bg-noche/10"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current stroke-[2.5]" strokeLinecap="round">
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>
    </aside>
  );
}

/** Un matecito que se asoma y saluda: es lo que llama la atención. */
const LittleMate = () => (
  <svg viewBox="0 0 40 44" aria-hidden className="saludo mt-1 h-11 w-10 shrink-0" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M25 18 31.5 3.5 36 2.5" stroke="#8d8a84" strokeWidth="2.6" />
    <path d="M8 18c-3.5 5-4.5 9-3.5 13.5C6 38 11 42 18 42s12-4 13.5-10.5c1-4.5 0-8.5-3.5-13.5Z" fill="#5b3a22" />
    <path d="M7 14.5h22a2 2 0 0 1 0 4.5H7a2 2 0 0 1 0-4.5Z" fill="#b9b4aa" />
    <path d="M10 24c-1.6 3.5-1.8 6-1 8.5" stroke="#9c6b45" strokeWidth="2" />
    <path className="vaporcito" d="M13 10c-1.5-2 1.5-3.5 0-6M19 9.5c-1.5-2 1.5-3.5 0-6" stroke="#5b3a22" strokeOpacity="0.45" strokeWidth="1.8" />
  </svg>
);
