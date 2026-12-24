"use client";

import { Suspense, useEffect, useRef } from "react";
import { Overlay } from "@/components/ui";
import type { Mate, Yerba } from "@/domain/catalog";
import type { Phase } from "@/domain/session";
import { ShareButton } from "@/features/compartir/ShareButton";
import { ShareNotice } from "@/features/compartir/ShareNotice";
import { useNotice } from "@/features/compartir/sharing";
import { isSettled } from "@/game/stopper";
import { useGame } from "@/game/store";
import { useRoutes, useTexts } from "@/i18n/client";
import { AtTable } from "./AtTable";
import { CebarPanel } from "./CebarPanel";
import { FailurePanel } from "./FailurePanel";
import { CalentarPanel, FormaPanel, TermoPanel, YerbaPanel } from "./PreparationPanels";
import { useStepTitle } from "./useStepTitle";

const PANELS: Record<Phase, () => React.ReactNode> = {
  calentar: CalentarPanel,
  termo: TermoPanel,
  yerba: YerbaPanel,
  forma: FormaPanel,
  cebar: CebarPanel,
};

export function Matear({ mate, yerba }: { mate: Mate; yerba: Yerba }) {
  const routes = useRoutes();
  const { table: t, mates } = useTexts();
  // El termo sigue en pantalla hasta que el tapón queda enroscado.
  const phase = useGame((s) => (isSettled(s.stopper) ? s.session.phase : "termo"));
  // Hasta que la escena se entera de la ruta, la sesión es de otro mate.
  const isHere = useGame(
    (s) => s.station === "mesa" && s.mateId === mate.id && s.yerbaId === yerba.id,
  );
  const isTerere = yerba.preparation === "terere";
  const mateName = mates[mate.id].name;
  return (
    <Overlay
      title={isTerere ? mateName : yerba.name}
      subtitle={isTerere ? undefined : mateName}
      back={
        isTerere
          ? { href: routes.mate(mate.id), label: t.backToGlass }
          : { href: routes.yerbas(mate.id), label: t.changeYerba }
      }
      layout={phase === "cebar" ? "card" : "panel"}
    >
      <Suspense>
        <AtTable mate={mate} yerba={yerba} />
      </Suspense>
      {isHere && <StepCard phase={phase} />}
    </Overlay>
  );
}

/** El paso en el que va el mate, con lo que se puede hacer ahora. */
function StepCard({ phase }: { phase: Phase }) {
  const title = useStepTitle(phase);
  const hasFailed = useGame((s) => s.session.failure !== null);
  // Se comparte lo que ya se probó: recién después del primer mate.
  const hasDrunk = useGame((s) => s.session.matesDrunk > 0);
  const notice = useNotice();
  const heading = useRef<HTMLHeadingElement>(null);
  const focusHeading = () => heading.current?.focus({ preventScroll: true });

  const step = hasFailed ? "fallo" : phase;
  const previous = useRef(step);
  useEffect(() => {
    if (previous.current !== step) focusHeading();
    previous.current = step;
  }, [step]);

  const Panel = hasFailed ? FailurePanel : PANELS[phase];
  const canShare = phase === "cebar" && !hasFailed && hasDrunk && !notice.isOpen;
  return (
    <div className="relative mx-auto w-full max-w-xl">
      {notice.isOpen && <ShareNotice onClose={focusHeading} />}
      <section className="rounded-2xl bg-noche/70 p-3 sm:p-4 short:p-3">
        <div
          className={`flex items-center justify-between gap-3 ${hasFailed ? "mb-1" : "mb-3 short:mb-1.5"}`}
        >
          <h2
            ref={heading}
            tabIndex={-1}
            className={`outline-none ${hasFailed ? "text-4xl leading-none tracking-tighter" : "text-xl leading-tight"}`}
          >
            {title}
          </h2>
          {canShare && <ShareButton />}
        </div>
        <Panel />
      </section>
    </div>
  );
}
