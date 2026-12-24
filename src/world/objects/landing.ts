import { MathUtils } from "three";
import type { MateId } from "@/domain/catalog";
import type { Session } from "@/domain/session";
import { isOverMate } from "@/game/flow";
import { levels, PILE, VESSELS } from "../geometry/vessels";
import { anchors, TABLE_Y, WORK } from "../layout";

/** Dónde cae el chorro, desde el centro: adelante de la bombilla, que así no lo tapa ni choca con el termo. */
const LANDING: Record<MateId, { x: number; z: number }> = {
  argentino: { x: 0.0135, z: 0.006 },
  camionero: { x: 0.0155, z: 0.006 },
  terere: { x: -0.006, z: -0.008 },
};

/** Hasta acá, el chorro pega en el borde del mate y no en la mesa. */
const RIM_REACH = 0.05;

interface Pour {
  session: Session;
  /** Metros que el chorro se corre del centro. */
  aim: number;
  /** Cuánta montañita hay, de 0 a 1. */
  mound: number;
}

/** Avisa a los demás objetos dónde pega lo que se vierte sobre el mate en uso. */
export function markLanding(id: MateId, { session, aim, mound }: Pour, seconds: number) {
  const { landing, mateSurface, pileTop } = anchors;
  const spec = VESSELS[id];
  const [x, y, z] = WORK.mate;
  const surfaceY = y + levels(spec, { ...session, mound }).landing;
  mateSurface.set(x + LANDING[id].x, surfaceY, z + LANDING[id].z);

  const isLoose = session.phase === "yerba";
  pileTop.set(x, surfaceY + 0.002 + (isLoose ? PILE * 0.5 : 0), z);

  const outsideY = TABLE_Y + (Math.abs(aim) < RIM_REACH ? spec.mouthY : 0.001);
  landing.set(
    MathUtils.damp(landing.x, mateSurface.x + aim, 7, seconds),
    isOverMate(aim) ? surfaceY : outsideY,
    mateSurface.z,
  );
}
