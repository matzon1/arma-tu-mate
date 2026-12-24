"use client";

import { buttonStyles } from "@/components/ui";
import { useDialog } from "@/features/cuenta/dialog";
import { useGame } from "@/game/store";
import { useTexts } from "@/i18n/client";
import { recipeOnTable } from "./onTable";

/** Queda a mano después del aviso, para quien se decide más tarde. */
export function ShareButton() {
  const open = useDialog((s) => s.open);
  const { share: t } = useTexts();
  const share = () => {
    const recipe = recipeOnTable();
    if (!recipe) return;
    useGame.getState().stop();
    open({ kind: "compartir", recipe });
  };
  return (
    <button type="button" onClick={share} className={`${buttonStyles("secondary")} -my-1.5 shrink-0`}>
      {t.open}
    </button>
  );
}
