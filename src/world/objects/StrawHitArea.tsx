import type { MateId } from "@/domain/catalog";
import { STRAWS } from "../straws";

/** La bombilla es finita: alrededor lleva un caño invisible, para poder agarrarla con el dedo. */
export function StrawHitArea({ id }: { id: MateId }) {
  const { tip, mouth } = STRAWS[id];
  const [dx, dy] = [mouth[0] - tip[0], mouth[1] - tip[1]];
  return (
    <mesh
      position={[(tip[0] + mouth[0]) / 2, (tip[1] + mouth[1]) / 2, 0]}
      rotation-z={Math.atan2(dy, dx) - Math.PI / 2}
    >
      <cylinderGeometry args={[0.019, 0.019, Math.hypot(dx, dy) + 0.02, 10]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}
