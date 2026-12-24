import { audioContext } from "./context";

/** Temas de `public/music`, en el orden en que suenan. Traen su propia entrada y salida suaves. */
const TRACKS = ["taza-de-te", "cafe-de-gatos"] as const;
/** Silencio entre un tema y otro, en segundos. */
const REST = 3;

/** Música de fondo. Se escucha mientras se baja, así que no ocupa memoria como los ruidos. */
class Music {
  private audio: HTMLAudioElement | null = null;
  private gain: GainNode | null = null;
  private track = 0;
  private level = 0;
  private waiting: ReturnType<typeof setTimeout> | undefined;

  /** De 0 a 1. Llega de a poco, en `seconds`; con 0 se apaga y queda en pausa donde estaba. */
  fadeTo(level: number, seconds: number) {
    if (level === this.level) return;
    const wasSilent = this.level === 0;
    this.level = level;
    const context = audioContext();
    if (!context) return;
    const { audio, gain } = this.open(context);
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(level, now, seconds / 3);
    clearTimeout(this.waiting);
    if (level === 0) this.waiting = setTimeout(() => audio.pause(), seconds * 1000 + 200);
    else if (wasSilent) this.resume();
  }

  private open(context: AudioContext) {
    if (this.audio && this.gain) return { audio: this.audio, gain: this.gain };
    const audio = new Audio(`/music/${TRACKS[this.track]}.mp3`);
    const gain = context.createGain();
    gain.gain.value = 0;
    // El volumen va por acá: en iPhone, el del reproductor no se puede tocar.
    context.createMediaElementSource(audio).connect(gain).connect(context.destination);
    audio.addEventListener("ended", () => {
      this.track = (this.track + 1) % TRACKS.length;
      audio.src = `/music/${TRACKS[this.track]}.mp3`;
      this.waiting = setTimeout(() => this.resume(), REST * 1000);
    });
    this.audio = audio;
    this.gain = gain;
    return { audio, gain };
  }

  private resume() {
    // Sin música el juego sigue igual.
    if (this.level > 0) void this.audio?.play().catch(() => {});
  }
}

export const music = new Music();
