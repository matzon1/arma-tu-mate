"use client";

import { flooding, type Phase } from "@/domain/session";
import { isSettled } from "@/game/stopper";
import { useGame } from "@/game/store";
import { isStrawIn } from "@/game/straw";
import { useTexts } from "@/i18n/client";

/** Título del paso, que cuenta lo que está pasando en la mesa. */
export function useStepTitle(phase: Phase) {
  const { table: t } = useTexts();
  const hasFailed = useGame((s) => s.session.failure !== null);
  const isHeating = useGame((s) => s.session.kettleStatus === "calentando");
  const isFlooding = useGame((s) => flooding(s.session) > 0.02);
  const isClosing = useGame((s) => s.session.phase !== "termo" && !isSettled(s.stopper));
  const isShaping = useGame((s) => s.session.shape !== null && !isStrawIn(s.straw));
  const hasMound = useGame((s) => s.session.shape === "montanita");

  if (hasFailed) return t.failed;
  if (isHeating) return t.heating;
  if (isFlooding) return t.overflowing;
  if (isClosing) return t.closing;
  if (isShaping && phase === "forma") return hasMound ? t.shaping : t.placingStraw;
  return t.titles[phase];
}
