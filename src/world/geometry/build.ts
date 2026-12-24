import { CatmullRomCurve3, LatheGeometry, Vector2, Vector3 } from "three";
import { innerRadius, type ProfilePoint } from "./vessels";

/** Torno con el perfil suavizado. `sharp` conserva los cantos tal cual. */
export function lathe(profile: readonly ProfilePoint[], sharp = false, segments = 96) {
  const raw = profile.map(([r, y]) => new Vector3(r, y, 0));
  const points = sharp
    ? raw
    : new CatmullRomCurve3(raw, false, "centripetal").getPoints(profile.length * 8);
  return new LatheGeometry(points.map((p) => new Vector2(Math.max(p.x, 0), p.y)), segments);
}

/** Sólido que ocupa el interior de un recipiente entre dos alturas. */
export function fillGeometry(
  inner: readonly ProfilePoint[],
  from: number,
  to: number,
  inset = 0.0006,
) {
  const points = [new Vector2(0, from)];
  for (let i = 0; i <= 26; i++) {
    // Más anillos abajo, donde la pared se cierra de golpe.
    const y = from + (to - from) * (i / 26) ** 1.8;
    points.push(new Vector2(Math.max(innerRadius(inner, y) - inset, 0), y));
  }
  points.push(new Vector2(0, to));
  return new LatheGeometry(points, 64);
}
