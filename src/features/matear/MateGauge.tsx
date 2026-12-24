"use client";

import { BRIM, VESSEL_ML } from "@/domain/session";
import { useGame } from "@/game/store";
import { useTexts } from "@/i18n/client";

/** Dónde está la marca: hasta acá entra sin tapar la yerba. */
const MARK = 100 / BRIM;

/** Cuánto tiene el mate, con la marca de hasta dónde llenarlo. */
export function MateGauge({ label }: { label: string }) {
  const t = useTexts().table;
  const ml = useGame((s) => Math.round(s.session.liquid * VESSEL_ML[s.session.preparation]));
  const full = useGame((s) => VESSEL_ML[s.session.preparation]);
  const share = useGame((s) => Math.round((s.session.liquid / BRIM) * 200) / 2);
  const isOver = ml > full;
  return (
    <div>
      <div className="flex items-baseline justify-between text-base leading-tight">
        <span>{label}</span>
        <span className="font-bold tabular-nums">
          {t.amountOf(ml, full)}
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(full * BRIM)}
        aria-valuenow={ml}
        aria-valuetext={isOver ? t.tooFull(ml) : t.amountOfSpoken(ml, full)}
        className="relative mt-1.5 h-3 overflow-hidden rounded-full bg-crema/20"
      >
        <div className="absolute inset-y-0 right-0 bg-brasa/35" style={{ left: `${MARK}%` }} />
        <div
          className={`h-full origin-left ${isOver ? "bg-brasa" : "bg-crema"}`}
          style={{ transform: `scaleX(${share / 100})` }}
        />
        <div className="absolute inset-y-0 w-0.5 bg-noche" style={{ left: `${MARK}%` }} />
      </div>
      <div className="mt-1 flex text-sm leading-tight">
        <span className="pr-2 text-right" style={{ width: `${MARK}%` }}>
          {t.fillToHere}
        </span>
        <span className="flex-1 text-right text-brasa">{t.overflows}</span>
      </div>
    </div>
  );
}
