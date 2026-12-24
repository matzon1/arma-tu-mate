import type { CebadoCountryId, MateId, YerbaId } from "@/domain/catalog";
import type { Phase } from "@/domain/session";
import { isIdealPour } from "@/game/froth";
import { isSettled } from "@/game/stopper";
import type { useGame } from "@/game/store";
import { isAtTable, type Subject } from "@/game/types";
import { MOLD, strawStage } from "@/game/straw";
import { stageHeight } from "../strawPose";
import { STRAWS } from "../straws";
import { MATE_DISPLAY, PACK_SHELF, SHELVES, TABLE_Y, WORK } from "../layout";

export interface Shot {
  target: readonly [number, number, number];
  /** Grados alrededor del objetivo y sobre el horizonte. */
  azimuth: number;
  elevation: number;
  /** Medio ancho y medio alto que tienen que entrar en cuadro. */
  fit: readonly [number, number];
  /** Dónde van los controles, si no es lo de siempre. Ver `Overlay`. */
  panel?: "bottom" | "card" | "dock";
}

const HOME: Shot = {
  target: [0.015, TABLE_Y + 0.15, 0],
  azimuth: 4, elevation: 12, fit: [0.345, 0.29], panel: "bottom",
};

const SHELF: Record<CebadoCountryId, Shot> = {
  argentina: { target: [SHELVES.x, 1.8, -1.35], azimuth: -7, elevation: -2, fit: [0.37, 0.33] },
  uruguay: { target: [SHELVES.x - 0.3, 1.28, -1.12], azimuth: -8, elevation: 8, fit: [0.24, 0.2] },
};

const [mateX, , mateZ] = WORK.mate;
const TABLE: Record<Phase, Shot> = {
  calentar: { target: [0.29, TABLE_Y + 0.13, -0.05], azimuth: 10, elevation: 13, fit: [0.24, 0.25] },
  termo: { target: [0.2, TABLE_Y + 0.23, -0.05], azimuth: 4, elevation: 15, fit: [0.3, 0.29] },
  yerba: { target: [-0.27, TABLE_Y + 0.13, 0], azimuth: 8, elevation: 24, fit: [0.24, 0.22] },
  forma: { target: [mateX, TABLE_Y + 0.09, mateZ], azimuth: 6, elevation: 48, fit: [0.1, 0.11] },
  cebar: { target: [-0.08, TABLE_Y + 0.135, 0], azimuth: 7, elevation: 32, fit: [0.24, 0.2], panel: "card" },
};

/** El vaso y la jarra. */
const TERERE_TABLE: Shot = { ...TABLE.cebar, target: [-0.04, TABLE_Y + 0.13, 0], azimuth: 4, elevation: 22, fit: [0.235, 0.19] };
/** De cerca, para ver girar el tapón y dónde se apoya. */
const STOPPER: Shot = { target: [0.03, TABLE_Y + 0.185, 0], azimuth: 2, elevation: 17, fit: [0.17, 0.175] };
/** De cerca, para ver el agua entrar en el termo. */
const FILLING: Shot = { target: [0.15, TABLE_Y + 0.29, -0.05], azimuth: 6, elevation: 16, fit: [0.3, 0.275] };
/** De cerca y desde arriba, para ver caer la yerba y cómo se va llenando el mate. */
const FALLING: Shot = { target: [mateX - 0.008, TABLE_Y + 0.137, mateZ], azimuth: 10, elevation: 40, fit: [0.112, 0.118] };

/** Un poco más atrás, para ver llegar la bombilla entera. */
const STRAW_ENTRY: Shot = { target: [mateX + 0.02, TABLE_Y + 0.15, mateZ], azimuth: 6, elevation: 33, fit: [0.13, 0.17] };

/** Desde el lado al que se inclina el mate, para ver adentro cómo se desliza la yerba. */
const LEANING: Shot = { target: [mateX - 0.012, TABLE_Y + 0.115, mateZ], azimuth: -34, elevation: 45, fit: [0.07, 0.074] };
/** Bien de cerca, para ver entrar la bombilla y cómo empuja. */
const LEVERING: Shot = { target: [mateX + 0.008, TABLE_Y + 0.108, mateZ], azimuth: 8, elevation: 47, fit: [0.06, 0.068] };

/** El mate que armó un amigo, con su yerba al lado. */
const INVITATION: Shot = { target: [mateX - 0.055, TABLE_Y + 0.1, mateZ - 0.02], azimuth: 9, elevation: 36, fit: [0.165, 0.13], panel: "card" };

/** Asomado al mate recién cebado, para ver la espumita. */
const FROTH: Shot = { target: [mateX + 0.012, TABLE_Y + 0.105, mateZ], azimuth: 12, elevation: 56, fit: [0.056, 0.05], panel: "card" };

/** Desde dónde se mira cada mate, para que no lo tapen ni la pava ni el termo. */
const MATE_AZIMUTH: Record<MateId, number> = { argentino: -13, camionero: 1, terere: 13 };

/** Dónde se muestra la bombilla, delante del mate. La altura es la de `stageHeight`. */
export const STRAW_STAGE = { x: 0.008, z: 0.1 };

function mateShot(id: MateId, subject: Subject): Shot {
  const [x, y, z] = MATE_DISPLAY[id];
  if (subject === "bombilla") {
    return {
      target: [x + STRAW_STAGE.x, y + stageHeight(id), z + STRAW_STAGE.z],
      azimuth: MATE_AZIMUTH[id], elevation: 9, fit: [0.1, STRAWS[id].reach + 0.004], panel: "dock",
    };
  }
  // Entran el mate y su bombilla, que está acostada adelante. El vaso lleva la naranja en el borde.
  const isTall = id === "terere";
  return {
    target: [x + 0.008, y + (isTall ? 0.057 : 0.045), z + 0.045],
    azimuth: MATE_AZIMUTH[id], elevation: 22, fit: [0.122, isTall ? 0.09 : 0.076], panel: "dock",
  };
}

function yerbaShot(id: YerbaId): Shot {
  // El tereré no pasa por acá: se lo mira en la mesa, con los mates.
  if (id === "terere-paraguayo") return HOME;
  const [x, y, z] = PACK_SHELF[id];
  return { target: [x, y + 0.1, z + 0.05], azimuth: -9, elevation: 3, fit: [0.08, 0.118], panel: "card" };
}

type View = Pick<
  ReturnType<typeof useGame.getState>,
  "station" | "mateId" | "yerbaId" | "countryId" | "session" | "subject" | "stopper" | "straw" | "held"
>;

export function shotFor(view: View): Shot {
  const { station, mateId, yerbaId, countryId, session, subject, stopper, straw, held } = view;
  if (station === "mate" && mateId) return mateShot(mateId, subject);
  if (station === "yerba" && yerbaId) return yerbaShot(yerbaId);
  if (station === "yerbas") return SHELF[countryId === "paraguay" ? "uruguay" : countryId];
  if (!isAtTable(station)) return HOME;
  if (session.preparation === "terere") return TERERE_TABLE;
  if (station === "invitacion") return INVITATION;
  // No se va del termo hasta que el tapón queda enroscado.
  if (!isSettled(stopper)) return STOPPER;
  if (isIdealPour(view)) return FROTH;
  if (held?.action === "echarYerba") return FALLING;
  if (held?.action === "pasarAlTermo") return FILLING;
  if (session.phase !== "forma" || session.shape === null) return TABLE[session.phase];
  const { molding } = strawStage(straw);
  if (molding === null) return STRAW_ENTRY;
  return molding < MOLD.back[0] + 0.35 ? LEANING : LEVERING;
}
