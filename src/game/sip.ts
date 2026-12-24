/** Un mate se toma de a chupadas cortas, con un respiro entre una y otra. */
export const SIPS = 3;
/** Lo que dura cada chupada y cada cuánto viene la otra, en segundos. */
export const SIP_SECONDS = 0.62;
export const SIP_PERIOD = 1.25;

/** Cuándo empieza cada una. */
export const SIP_MOMENTS = Array.from({ length: SIPS }, (_, index) => ({ index, at: index * SIP_PERIOD }));

/** Cómo va a los `elapsed` segundos de apoyar la boca: si está chupando y qué parte tomó ya. */
export function sipAt(elapsed: number) {
  if (elapsed <= 0) return { isSucking: false, share: 0 };
  const index = Math.min(SIPS - 1, Math.floor(elapsed / SIP_PERIOD));
  const t = Math.min(1, (elapsed - index * SIP_PERIOD) / SIP_SECONDS);
  return { isSucking: t < 1, share: (index + t) / SIPS };
}
