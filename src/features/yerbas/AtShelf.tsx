"use client";

import { useSearchParams } from "next/navigation";
import { CEBADO_COUNTRIES, type Mate } from "@/domain/catalog";
import { AtStation } from "@/game/AtStation";
import { SHELF_PARAM } from "@/lib/routes";

/** El estante, en el país que se pidió o en el del mate. */
export function AtShelf({ mate }: { mate: Mate }) {
  const wanted = useSearchParams().get(SHELF_PARAM);
  const country = CEBADO_COUNTRIES.find((id) => id === wanted);
  return <AtStation station="yerbas" mateId={mate.id} countryId={country ?? mate.countryId} />;
}
