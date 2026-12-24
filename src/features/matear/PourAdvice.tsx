"use client";

import { flooding, isWellServed, VESSEL_ML } from "@/domain/session";
import { bestKettle, isIdealPour } from "@/game/froth";
import { isOverMate } from "@/game/flow";
import { useGame } from "@/game/store";
import type { Lead } from "@/i18n/es/screens";
import { useTexts } from "@/i18n/client";

type Situation = "volcando" | "pasado" | "casi" | "ideal" | "servido" | "demasiado" | "aprender" | "tranquilo";

/** Con lo que ya tiene más lo elegido, ¿se pasa de la marca? */
export const wouldFlood = ({ session, servingMl }: ReturnType<typeof useGame.getState>) =>
  Math.round(session.liquid * VESSEL_ML[session.preparation]) + servingMl > VESSEL_ML[session.preparation];

/** Qué hace falta decir ahora mismo. */
function situationOf(state: ReturnType<typeof useGame.getState>): Situation {
  const { session, held, flow, aim } = state;
  const isPouring = held?.action === "cebar" && flow > 0;
  if (isPouring && !isOverMate(aim)) return "volcando";
  if (flooding(session) > 0.02) return "pasado";
  if (isPouring && held.mode === "pressed" && session.liquid > 0.72) return "casi";
  if (isIdealPour(state)) return "ideal";
  if (held === null && wouldFlood(state)) return session.liquid > 0.05 ? "servido" : "demasiado";
  return session.matesDrunk === 0 && held === null ? "aprender" : "tranquilo";
}

/** Cómo se ceba, y qué pasa si uno se descuida. */
export function PourAdvice() {
  const situation = useGame(situationOf);
  const t = useTexts().table;
  const vessel = t.vessels[useGame((s) => s.session.preparation)];
  const servingMl = useGame((s) => s.servingMl);
  // La cantidad está bien y lo que falta es la temperatura de esa yerba.
  const betterAt = useGame((s) => (isWellServed(s.session) && s.session.temperature !== bestKettle(s) ? bestKettle(s) : null));

  const alarm = { volcando: vessel.over, pasado: t.advice.past, casi: t.advice.almost };
  if (situation === "volcando" || situation === "pasado" || situation === "casi") {
    return (
      <p role="alert" className="rounded-xl bg-brasa px-3 py-2 text-lg leading-snug font-bold text-noche">
        {alarm[situation]}
      </p>
    );
  }
  if (situation === "ideal") {
    return (
      <p role="status" className="text-lg leading-snug">
        <Emphasis text={t.advice.ideal} />
      </p>
    );
  }
  return (
    <div className="grid gap-2 text-base leading-snug">
      {situation === "aprender" && (
        <ul className="grid gap-1 short:hidden">
          <li>
            <Emphasis text={t.advice.tapPour(servingMl)} />
          </li>
          <li>
            <Emphasis text={vessel.hold} />
          </li>
        </ul>
      )}
      {situation === "servido" && (
        <p>
          <strong>{t.advice.served}</strong>{" "}
          {betterAt ? t.advice.betterAt(betterAt) : t.advice.anotherIsTooMuch(servingMl)}
        </p>
      )}
      {situation === "demasiado" && (
        <p>
          <Emphasis text={[`${servingMl} ml ${vessel.tooMuch[0]}`, vessel.tooMuch[1]]} />
        </p>
      )}
      <p className="rounded-xl border border-brasa/60 px-3 py-2 short:py-1 short:text-sm">
        <Emphasis text={vessel.caution} className="text-brasa" />
      </p>
    </div>
  );
}

const Emphasis = ({ text: [strong, rest], className }: { text: Lead; className?: string }) => (
  <>
    <strong className={className}>{strong}</strong> {rest}
  </>
);
