let context: AudioContext | null = null;

/** La única salida de audio del sitio. El navegador recién la deja sonar después de un toque. */
export function audioContext(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

/** El reloj del audio, sin abrir la salida si todavía nadie hizo ruido. */
export const audioTime = () => context?.currentTime ?? 0;
