"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import type { Mate, Yerba } from "@/domain/catalog";
import { parsePreset } from "@/domain/recipe";
import { AtStation } from "@/game/AtStation";

/** La mesa, con las cantidades que traiga el enlace de un amigo. */
export function AtTable({ mate, yerba }: { mate: Mate; yerba: Yerba }) {
  const query = useSearchParams().toString();
  const preset = useMemo(
    () => parsePreset(Object.fromEntries(new URLSearchParams(query)), yerba.preparation),
    [query, yerba.preparation],
  );
  return (
    <AtStation
      station="mesa"
      mateId={mate.id}
      yerbaId={yerba.id}
      countryId={yerba.countryId}
      preset={preset}
    />
  );
}
