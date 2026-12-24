"use client";

import { useMemo } from "react";
import { InstancedMesh, Object3D, SphereGeometry, Vector3 } from "three";
import { seeded } from "../geometry/random";
import { innerRadius, type ProfilePoint } from "../geometry/vessels";
import { clearMaterial } from "../materials/clear";
import { useDetailed } from "../quality";

const outward = new Vector3();
const Z = new Vector3(0, 0, 1);

/** Gotitas que se condensan en el vidrio frío. `profile`: la pared de afuera, de arriba a abajo. */
export function Dew({ profile }: { profile: readonly ProfilePoint[] }) {
  const detailed = useDetailed();
  const drops = useMemo(() => {
    const count = detailed ? 1300 : 420;
    const random = seeded(41);
    const drops = new InstancedMesh(
      new SphereGeometry(1, 9, 6),
      clearMaterial({ color: "#fdf6ea", body: 0.05, edge: 0.3, roughness: 0.02 }),
      count,
    );
    const [[, high], [, low]] = [profile[0], profile[profile.length - 1]];
    const helper = new Object3D();
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      // Arriba del jugo el vidrio está menos frío y junta menos.
      const y = low + (high - low) * (1 - random() ** 0.72 * 0.86 - 0.05);
      const r = innerRadius(profile, y);
      const slope = (innerRadius(profile, y + 0.003) - innerRadius(profile, y - 0.003)) / 0.006;
      outward.set(Math.cos(angle), -slope, Math.sin(angle)).normalize();
      const size = 0.00018 + random() ** 5 * 0.0014;
      // Las más pesadas ya empezaron a correrse para abajo.
      const run = size > 0.0009 && random() < 0.4 ? 1.7 : 1.1;
      helper.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      helper.quaternion.setFromUnitVectors(Z, outward);
      helper.scale.set(size, size * run, size * 0.55);
      helper.updateMatrix();
      drops.setMatrixAt(i, helper.matrix);
    }
    drops.renderOrder = 6;
    drops.raycast = () => {};
    return drops;
  }, [profile, detailed]);
  return <primitive object={drops} />;
}
