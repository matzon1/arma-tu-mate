"use client";

import { useLayoutEffect } from "react";
import type { CountryId, MateId, YerbaId } from "@/domain/catalog";
import type { Preset } from "@/domain/recipe";
import { useGame } from "./store";
import type { Station } from "./types";

interface AtStationProps {
  station: Station;
  mateId?: MateId;
  yerbaId?: YerbaId;
  countryId?: CountryId;
  /** Tiene que ser siempre el mismo objeto mientras no cambie. */
  preset?: Preset | null;
}

/** La ruta manda: le avisa a la escena dónde pararse. */
export function AtStation({ station, mateId, yerbaId, countryId, preset }: AtStationProps) {
  useLayoutEffect(() => {
    useGame.getState().goTo({
      station,
      ...(mateId && { mateId }),
      ...(yerbaId && { yerbaId }),
      ...(countryId && { countryId }),
      ...(preset && { preset }),
    });
  }, [station, mateId, yerbaId, countryId, preset]);
  return null;
}
