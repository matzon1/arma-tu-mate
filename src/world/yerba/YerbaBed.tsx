"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { MateId, YerbaCut } from "@/domain/catalog";
import { radiusTable, VESSELS } from "../geometry/vessels";
import { CUTS, usePhoto } from "../materials/yerba";
import { moundOf } from "../molding";
import { settle, type Contents } from "./contents";
import { SIDE_TURNS } from "./glassSide";
import { createParts, layOut, type Parts } from "./parts";
import type { Bed } from "./terrain";

/** Cuadros que se dibuja vacío al aparecer: así la placa de video ya lo conoce cuando hace falta. */
const WARM_UP = 4;

interface YerbaBedProps {
  mateId: MateId;
  cut: YerbaCut;
  read: () => Contents;
  juice?: boolean;
}

/** La yerba servida, con el agua, la espuma y las burbujas. */
export function YerbaBed({ mateId, cut, read, juice = false }: YerbaBedProps) {
  const spec = VESSELS[mateId];
  const isClear = spec.isClear === true;
  const look = isClear ? "vaso" : cut;
  const yerba = usePhoto(`yerba-${look}`);
  const side = usePhoto(`yerba-${look}`, SIDE_TURNS);
  const foam = usePhoto("espuma");
  const bubbles = usePhoto("espumita");
  const parts = useMemo(
    () => createParts(look, juice, { yerba, side, foam, bubbles }),
    [look, juice, yerba, side, foam, bubbles],
  );
  // La montañita se calcula ahora, mientras carga, y no justo cuando empieza a moverse.
  const bed = useMemo<Bed>(
    () => ({
      spec,
      look: CUTS[look],
      radiusAt: radiusTable(spec.inner),
      hill: isClear ? null : moundOf(mateId),
    }),
    [spec, look, isClear, mateId],
  );
  const shown = useRef<{ parts: Parts; now: Contents; warm: number } | null>(null);

  useFrame((_, delta) => {
    const target = read();
    const isNew = shown.current?.parts !== parts;
    if (isNew) shown.current = { parts, now: { ...target }, warm: WARM_UP };
    const state = shown.current!;
    const { isChanged, isMoved } = settle(state.now, target, Math.min(delta, 0.1));
    const isWarming = state.warm > 0;
    if (isWarming) state.warm--;
    if (!isChanged && !isNew && !isWarming) return;
    layOut(parts, bed, state.now, isMoved || isNew || isWarming);
    // Recién cargado: se dibuja entero aunque no se vea nada.
    if (state.warm > 0)
      for (const part of [parts.surface, parts.flakes.group, parts.pool.surface, parts.pool.bubbles])
        part.visible = true;
  });

  return (
    <group>
      <primitive object={parts.surface} />
      <primitive object={parts.flakes.group} />
      <primitive object={parts.pool.surface} />
      <primitive object={parts.pool.bubbles} />
      {isClear && (
        <>
          <primitive object={parts.yerbaSide} />
          <primitive object={parts.liquidSide} />
        </>
      )}
    </group>
  );
}
