/** Un movimiento con tiempos propios: el tapón del termo, la bombilla. */
export interface Clock {
  /** Segundos desde que empezó; `Infinity` cuando ya terminó. */
  elapsed: number;
}

export type Span = readonly [from: number, to: number];

export const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};
/** Avance de 0 a 1 dentro de un tramo, parejo. */
export const linear = (time: number, [from, to]: Span) =>
  Math.min(1, Math.max(0, (time - from) / (to - from)));
/** Lo mismo, pero arrancando y frenando de a poco. */
export const within = (time: number, span: Span) => smooth(linear(time, span));

/** Los momentos por los que se pasó entre un cuadro y el siguiente. */
export function crossed<Moment extends { at: number }>(
  before: Clock & { isSame: boolean },
  now: Clock,
  moments: readonly Moment[],
): Moment[] {
  if (now.elapsed === Infinity) return [];
  const from = before.isSame && before.elapsed <= now.elapsed ? before.elapsed : -1;
  return moments.filter(({ at }) => at > from && at <= now.elapsed);
}
