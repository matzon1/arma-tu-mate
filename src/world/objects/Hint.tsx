"use client";

import { Html } from "@react-three/drei";
import { canPour, canTurnOnKettle, type Session } from "@/domain/session";
import { isSettled } from "@/game/stopper";
import { useGame } from "@/game/store";
import type { Station } from "@/game/types";
import type { Texts } from "@/i18n";
import { useTexts } from "@/i18n/client";
import { WORK } from "../layout";

type Point = [number, number, number];
const above = ([x, y, z]: readonly [number, number, number], height: number): Point => [x, y + height, z];

function hintFor(t: Texts["table"]["hints"], station: Station, session: Session): { text: string; at: Point } | null {
  if (station !== "mesa") return null;
  if (canTurnOnKettle(session)) return { text: t.turnOnKettle, at: above(WORK.kettle, 0.35) };
  if (session.phase === "termo") return { text: t.fillThermos, at: above(WORK.kettle, 0.35) };
  if (session.phase === "yerba" && session.yerba === 0)
    return { text: t.pack, at: above(WORK.pack, 0.24) };
  if (canPour(session) && session.matesDrunk === 0 && session.liquid < 0.05) {
    return session.preparation === "terere"
      ? { text: t.jug, at: above(WORK.jug, 0.265) }
      : { text: t.thermos, at: above(WORK.thermos, 0.33) };
  }
  return null;
}

/** Cartelito sobre lo próximo que se puede tocar. */
export function Hint() {
  const { hints } = useTexts().table;
  const station = useGame((s) => s.station);
  const session = useGame((s) => s.session);
  const isBusy = useGame((s) => s.held !== null || !isSettled(s.stopper));
  const hint = isBusy ? null : hintFor(hints, station, session);
  if (!hint) return null;
  return (
    <Html position={hint.at} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
      <p className="hint">{hint.text}</p>
    </Html>
  );
}
