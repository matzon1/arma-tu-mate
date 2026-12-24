"use client";

import { useId } from "react";
import { Button } from "@/components/ui";
import { maxServingMl, MIN_SERVING_ML } from "@/domain/recipe";
import {
  canDrink,
  canPour,
  flooding,
  isReservoirEmpty,
  isYerbaWashed,
  RESERVOIR_CAPACITY,
  VESSEL_ML,
} from "@/domain/session";
import { useGame } from "@/game/store";
import { useTexts } from "@/i18n/client";
import { ActionButton } from "./ActionButton";
import { MateGauge } from "./MateGauge";
import { PourAdvice, wouldFlood } from "./PourAdvice";

export function CebarPanel() {
  const id = useId();
  const preparation = useGame((s) => s.session.preparation);
  const t = useTexts().table;
  const vessel = t.vessels[preparation];
  const vesselMl = VESSEL_ML[preparation];
  const servingMl = useGame((s) => s.servingMl);
  const setServingMl = useGame((s) => s.setServingMl);
  const left = useGame((s) => Math.round(s.session.reservoir * vesselMl));
  const spilled = useGame((s) => Math.round(s.session.spilled * vesselMl));
  // Si otra cebada lo rebalsa, el botón que se destaca es el de tomar.
  const isRisky = useGame((s) => flooding(s.session) > 0.02 || (s.held === null && wouldFlood(s)));
  const drunk = useGame((s) => s.session.matesDrunk);
  const pourable = useGame((s) => canPour(s.session));
  const drinkable = useGame((s) => canDrink(s.session));
  const isEmpty = useGame((s) => isReservoirEmpty(s.session));
  const isWashed = useGame((s) => isYerbaWashed(s.session));
  const dispatch = useGame((s) => s.dispatch);
  const total = RESERVOIR_CAPACITY[preparation] * vesselMl;

  return (
    <div className="grid gap-3 short:gap-2">
      <MateGauge label={vessel.label} />
      {!isEmpty && !isWashed && <PourAdvice />}
      <dl className="flex flex-wrap gap-x-5 text-base leading-tight tabular-nums short:hidden">
        <Fact term={vessel.fact} value={t.amountOf(left, total)} />
        {spilled > 0 && <Fact term={t.spilled} value={`${spilled} ml`} />}
        {drunk > 0 && <Fact term={t.drunk} value={String(drunk)} />}
      </dl>
      <div className="pointer-events-auto flex items-center gap-3">
        <label htmlFor={id} className="shrink-0">
          {vessel.amount}
        </label>
        <input
          id={id}
          type="range"
          min={MIN_SERVING_ML}
          max={maxServingMl(preparation)}
          step={5}
          value={servingMl}
          onChange={(event) => setServingMl(event.target.valueAsNumber)}
          aria-valuetext={t.spoken(servingMl)}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-crema"
        />
        <output htmlFor={id} className="w-16 text-right text-lg font-bold tabular-nums">
          {servingMl} ml
        </output>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <ActionButton
          action="cebar"
          label={t.pour}
          disabled={!pourable}
          variant={isRisky || !pourable ? "secondary" : "primary"}
        />
        <ActionButton
          action="tomar"
          label={t.drink}
          disabled={!drinkable}
          variant={drinkable ? "primary" : "secondary"}
        />
      </div>
      {(isEmpty || isWashed) && (
        <div className="flex flex-wrap items-center justify-between gap-2" role="status">
          <p>{isEmpty ? vessel.empty : t.washed}</p>
          <div className="flex gap-2">
            {isEmpty && (
              <Button variant="secondary" onClick={() => dispatch({ type: "rellenar" })}>
                {vessel.refill}
              </Button>
            )}
            {isWashed && (
              <Button variant="secondary" onClick={() => dispatch({ type: "cambiarYerba" })}>
                {t.newYerba}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex gap-1.5">
      <dt>{term}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}
