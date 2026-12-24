"use client";

import type { ThreeEvent } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { findYerba, type MateId } from "@/domain/catalog";
import { canDrink } from "@/domain/session";
import { frothOf } from "@/game/froth";
import { useGame } from "@/game/store";
import { isAtTable, type Subject } from "@/game/types";
import { useRoutes } from "@/i18n/client";
import { MATE_DISPLAY } from "../layout";
import { strawTrace } from "../strawPose";
import { EMPTY, type Contents } from "../yerba/contents";
import { YerbaBed } from "../yerba/YerbaBed";
import { Bombilla, StrawSeat } from "./Bombilla";
import { Chill } from "./Chill";
import { useChoose } from "./choose";
import { HitArea } from "./HitArea";
import { Model } from "./Model";
import { StrawHitArea } from "./StrawHitArea";
import { TableShadow, type ShadowName } from "./TableShadow";
import { useGrab } from "./useGrab";
import { useMateMotion } from "./useMateMotion";
import { useSilhouette } from "./useSilhouette";
import { Vaso } from "./Vaso";

const LYING_SHADOW: Record<MateId, ShadowName> = {
  argentino: "bombilla-tradicional",
  camionero: "bombilla-camionera",
  terere: "bombilla-terere",
};

/** El tereré viene armado: yerba, hielo, menta y naranja, todavía sin jugo. */
const READY: Contents = { ...EMPTY, yerba: 1 };
/** Al parar de echar, el montoncito se asienta un poco. */
const SETTLED_PILE = 0.55;

const dry = () => 0;
const juiceLevel = () => useGame.getState().session.liquid;

/** De cerca, se gira lo que se agarra: el mate o la bombilla. */
const takeUp = (subject: Subject) => ({
  onPointerDown: (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    useGame.getState().look(subject);
  },
});

export function Mate({ id }: { id: MateId }) {
  const router = useRouter();
  const routes = useRoutes();
  const { body, tilt, seat, straw, strawShade, moving } = useMateMotion(id);

  const isOnTable = useGame((s) => isAtTable(s.station));
  const isChosen = useGame((s) => s.mateId === id);
  const isFocused = useGame((s) => s.station === "mate") && isChosen;
  const canSip = useGame((s) => s.station === "mesa" && canDrink(s.session));
  const isTerere = useGame((s) => s.session.preparation === "terere");
  const cut = useGame((s) => (isChosen && findYerba(s.yerbaId ?? "")?.cut) || "gruesa");
  const isWorking = isOnTable && isChosen;
  const isVisible = !isOnTable || isChosen;
  const isIced = id === "terere" && (!isOnTable || isTerere);

  const read = (): Contents => {
    const state = useGame.getState();
    const { session, station, held, flow } = state;
    // Mientras se elige, el mate está vacío: la yerba se ve recién en la mesa.
    if (!isAtTable(station)) return id === "terere" ? READY : EMPTY;
    const isFalling = held?.action === "echarYerba" && flow > 0;
    const { x, z, dig, mound, molding } = strawTrace(moving.current, id);
    return {
      yerba: session.yerba,
      liquid: session.liquid,
      mound,
      molding,
      pile: isFalling ? 1 : session.shape === null ? SETTLED_PILE : 0,
      wear: session.yerbaWear,
      froth: frothOf(state),
      dig,
      strawX: x,
      strawZ: z,
    };
  };

  // En la mesa van juntos. De cerca se marca cada uno por separado, que es como se giran.
  const isPickable = isOnTable ? isWorking && canSip : true;
  const cursor = isOnTable || isFocused ? "grab" : "pointer";
  const whole = useSilhouette(id, isFocused ? [body] : [body, straw], isPickable, cursor);
  const alone = useSilhouette("bombilla", [straw], isFocused, "grab");
  const grab = useGrab(isWorking && canSip ? "tomar" : null);
  const choose = useChoose(!isOnTable && !isFocused, () => router.push(routes.mate(id)));
  const touch = isOnTable ? (isChosen ? grab : {}) : choose;

  return (
    <>
      <group
        ref={body}
        position={MATE_DISPLAY[id]}
        visible={isVisible}
        {...touch}
        {...(isFocused && takeUp("mate"))}
        {...whole}
      >
        <group ref={tilt}>
          {id === "terere" ? <Vaso /> : <Model name={`mate-${id}`} />}
          {isIced && <Chill liquid={isWorking ? juiceLevel : dry} />}
          <YerbaBed mateId={id} cut={cut} read={read} juice={isIced} />
          <StrawSeat mateId={id} ref={seat} />
          {isVisible && <HitArea radius={0.062} height={0.2} />}
        </group>
      </group>
      <group
        ref={straw}
        visible={isVisible}
        {...touch}
        {...(isFocused && takeUp("bombilla"))}
        {...(isFocused ? alone : whole)}
      >
        <Bombilla mateId={id} />
        {!isOnTable && <StrawHitArea id={id} />}
      </group>
      <group ref={strawShade} />
      {isVisible && (
        <>
          <TableShadow name={LYING_SHADOW[id]} of={strawShade} order={3} />
          <TableShadow name={id} of={body} order={1} />
          {id === "camionero" && <TableShadow name="patas" of={body} turning={tilt} order={1} />}
        </>
      )}
    </>
  );
}
