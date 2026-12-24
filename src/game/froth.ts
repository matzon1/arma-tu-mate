import { WATER } from "@/domain/catalog";
import { IDEAL_LIQUID, isWellServed } from "@/domain/session";
import type { useGame } from "./store";

type View = Pick<ReturnType<typeof useGame.getState>, "session" | "yerbaId" | "held">;

const ramp = (x: number, from: number, to: number) => Math.min(1, Math.max(0, (x - from) / (to - from)));

/** Con otra temperatura también hace espuma, pero menos. */
const OFF_TEMPERATURE = 0.42;

/** La temperatura que mejor le va a la yerba elegida. */
export const bestKettle = ({ yerbaId }: Pick<View, "yerbaId">) =>
  (yerbaId && WATER[yerbaId]?.kettle) || null;

const isBestWater = (view: Pick<View, "session" | "yerbaId">) => view.session.temperature === bestKettle(view);

/** Espumita que tiene el mate, de 0 a 1. Se tapa si se pasa de agua. */
export function frothOf(view: Pick<View, "session" | "yerbaId">) {
  const { liquid, preparation } = view.session;
  if (preparation !== "cebado") return 0;
  const amount = ramp(liquid, 0.25, IDEAL_LIQUID.from) * (1 - ramp(liquid, IDEAL_LIQUID.to, 1.3));
  return amount * (isBestWater(view) ? 1 : OFF_TEMPERATURE);
}

/** Cantidad justa, a la temperatura de esa yerba, y ya se dejó de echar. */
export const isIdealPour = (view: View) => view.held === null && isWellServed(view.session) && isBestWater(view);
