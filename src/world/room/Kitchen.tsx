"use client";

import { useGLTF, useTexture } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import { MathUtils, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, NoColorSpace, SRGBColorSpace, type Group } from "three";
import { ROOM } from "../layout";
import { TableReflection } from "../light/TableReflection";
import { bakeInto } from "../materials/baked";
import { useParts } from "../objects/Model";
import { useDetailed } from "../quality";

/** Material de la tapa de la mesa en `blender/cocina.py`. */
const TABLE_TOP = "roble";

/** La casa, los muebles y las cosas que no se tocan, con su luz ya calculada. */
export function Kitchen() {
  const room = useRef<Group>(null);
  const isDetailed = useDetailed();
  return (
    <>
      <group ref={room}>
        <Baked group="casa" />
        <Baked group="muebles" />
        <Baked group="cosas" />
        <Garden />
        <ClockHands />
      </group>
      {isDetailed && <TableReflection without={room} />}
    </>
  );
}

function Baked({ group }: { group: "casa" | "muebles" | "cosas" }) {
  const { scene } = useGLTF(`/models/cocina-${group}.glb`);
  const light = useTexture(`/luz/${group}.webp`, (texture) => {
    texture.flipY = false;
    texture.colorSpace = NoColorSpace;
    texture.channel = 1;
    texture.anisotropy = 4;
  });
  const isDetailed = useDetailed();
  useMemo(() => {
    scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const material: unknown = node.material;
      if (!(material instanceof MeshStandardMaterial)) return;
      if (material instanceof MeshPhysicalMaterial) material.transmission = 0;
      for (const map of [material.map, material.normalMap, material.roughnessMap]) {
        if (map) map.anisotropy = 16;
      }
      bakeInto(material, light, isDetailed && material.name === TABLE_TOP);
      material.needsUpdate = true;
    });
  }, [scene, light, isDetailed]);
  return <primitive object={scene} />;
}

/** Lo que se ve por la ventana, fuera de foco y con mucha luz. */
function Garden() {
  const view = useTexture("/env/garden.webp", (texture) => {
    texture.colorSpace = SRGBColorSpace;
  });
  return (
    <mesh position={[-1.25, 1.8, -3.7]}>
      <planeGeometry args={[6.5, 4.8]} />
      <meshBasicMaterial map={view} color={[5, 5, 5]} />
    </mesh>
  );
}

const HANDS = ["wall_clock_hours_hand", "wall_clock_minute_hand", "wall_clock_second_hand"] as const;
/** Adónde apunta cada aguja en el modelo: grados desde las 12, en el sentido del reloj. */
const MODELED_AT = [-55.23, 57.81, 170.53];

/** Reloj de pared en hora. */
function ClockHands() {
  const hands = useParts("wall_clock", HANDS);
  /** Las piezas tienen su origen en el medio: giran colgadas del eje, que es el centro del reloj. */
  const axles = useRef<(Group | null)[]>([]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = new Date();
      const minutes = now.getMinutes() + now.getSeconds() / 60;
      const shares = [((now.getHours() % 12) + minutes / 60) / 12, minutes / 60, now.getSeconds() / 60];
      axles.current.forEach((axle, i) => axle?.rotation.set(0, 0, MathUtils.degToRad(MODELED_AT[i] - shares[i] * 360)));
      // Justo cuando cambia el segundo, para no saltearse ninguno.
      timer = setTimeout(tick, 1000 - now.getMilliseconds());
    };
    tick();
    return () => clearTimeout(timer);
  }, []);
  return (
    <group position={[0.17, 1.98, ROOM.back + 0.004]}>
      {HANDS.map((name, i) => (
        <group key={name} ref={(axle) => void (axles.current[i] = axle)}>
          <primitive object={hands[name]} />
        </group>
      ))}
    </group>
  );
}
