"use client";

import { buttonStyles } from "@/components/ui";
import { useTexts } from "@/i18n/client";
import { useShare } from "./sharing";

/** Queda a mano después del aviso, para quien se decide más tarde. */
export function ShareButton() {
  const share = useShare();
  const { share: t } = useTexts();
  return (
    <button type="button" onClick={share} className={`${buttonStyles("secondary")} -my-1.5 shrink-0`}>
      {t.open}
    </button>
  );
}
