/** Cilindro invisible: agranda la zona que responde al dedo. */
export function HitArea({ radius, height, x = 0 }: { radius: number; height: number; x?: number }) {
  return (
    <mesh position={[x, height / 2, 0]}>
      <cylinderGeometry args={[radius, radius, height, 12]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
    </mesh>
  );
}
