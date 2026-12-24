import { audioContext, audioTime } from "./context";

/** Suenan mientras dura lo que las causa. */
export type LoopName =
  | "pava"
  | "hervor"
  | "agua-caliente"
  | "cebada"
  | "jugo"
  | "yerba";

/** Suenan una vez, de principio a fin. */
export const CUES = [
  "corte", "desenrosque", "enrosque", "tapon-sale", "tapon-apoya", "deslizar", "barrido", "bombilla", "sorbo", "ruidito",
] as const;
export type CueName = (typeof CUES)[number];

export interface Cue {
  name: CueName;
  level: number;
  /** Más grave o más agudo que la grabación, que es 1. */
  rate?: number;
}

type SoundName = LoopName | CueName;

const FADE = 0.15;
/** La yerba no arranca de golpe: empieza de a poco y se apaga con las últimas hojitas. */
const SLOW: Partial<Record<LoopName, number>> = { yerba: 0.7 };
const fadeOf = (name: LoopName) => SLOW[name] ?? FADE;
/** Cola que se funde con el comienzo para que el bucle no se note. */
const SEAM = 0.35;

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

/** Reproduce las grabaciones de `public/sounds`, en bucle o sueltas. */
class Player {
  private buffers = new Map<SoundName, Promise<AudioBuffer>>();
  private voices = new Map<LoopName, Voice>();
  private wanted = new Map<LoopName, number>();
  private cues = new Set<Voice>();

  /** Define qué suena y con qué volumen; lo que no figura se apaga. */
  mix(levels: Partial<Record<LoopName, number>>) {
    const next = new Map(Object.entries(levels) as [LoopName, number][]);
    for (const name of this.wanted.keys()) if (!next.has(name)) this.stop(name);
    this.wanted = next;
    for (const [name, level] of next) {
      const voice = this.voices.get(name);
      if (voice) this.ramp(voice.gain, level, fadeOf(name));
      else void this.start(name);
    }
  }

  play({ name, level, rate = 1 }: Cue) {
    const context = audioContext();
    if (!context) return;
    const asked = context.currentTime;
    this.load(context, name)
      .then((buffer) => {
        // Si la grabación llegó tarde, ya no acompaña a lo que se ve.
        if (context.currentTime > asked + 0.25) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        const gain = context.createGain();
        gain.gain.value = level;
        source.connect(gain).connect(context.destination);
        const voice = { source, gain };
        this.cues.add(voice);
        source.onended = () => this.cues.delete(voice);
        source.start();
      })
      .catch(() => {});
  }

  /** Apaga todo, también lo que sonaba suelto. */
  silence() {
    this.mix({});
    for (const { source, gain } of this.cues) {
      this.ramp(gain, 0);
      source.stop(audioTime() + FADE * 4);
    }
    this.cues.clear();
  }

  preload(names: readonly SoundName[]) {
    const context = audioContext();
    if (context) names.forEach((name) => void this.load(context, name).catch(() => {}));
  }

  private async start(name: LoopName) {
    const context = audioContext();
    if (!context) return;
    let buffer: AudioBuffer;
    try {
      buffer = await this.load(context, name);
    } catch {
      return; // Sin sonido el juego sigue igual.
    }
    // Mientras cargaba pudo haberse apagado, o haber arrancado por otro lado.
    const level = this.wanted.get(name);
    if (level === undefined || this.voices.has(name)) return;

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(gain).connect(context.destination);
    source.start();
    this.voices.set(name, { source, gain });
    this.ramp(gain, level, fadeOf(name));
  }

  private stop(name: LoopName) {
    const voice = this.voices.get(name);
    if (!voice) return;
    this.voices.delete(name);
    this.ramp(voice.gain, 0, fadeOf(name));
    voice.source.stop(audioTime() + fadeOf(name) * 4);
  }

  private ramp(gain: GainNode, level: number, fade = FADE) {
    const now = audioTime();
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(level, now, fade / 2);
  }

  private load(context: AudioContext, name: SoundName) {
    let pending = this.buffers.get(name);
    if (!pending) {
      pending = fetch(`/sounds/${name}.mp3`)
        .then((response) => {
          if (!response.ok) throw new Error(`No se pudo cargar ${name}`);
          return response.arrayBuffer();
        })
        .then((data) => context.decodeAudioData(data))
        .then((buffer) => (isCue(name) ? buffer : seamless(context, buffer)));
      pending.catch(() => this.buffers.delete(name));
      this.buffers.set(name, pending);
    }
    return pending;
  }
}

const isCue = (name: SoundName): name is CueName => (CUES as readonly string[]).includes(name);

function seamless(context: AudioContext, input: AudioBuffer): AudioBuffer {
  const seam = Math.floor(SEAM * input.sampleRate);
  const length = input.length - seam;
  if (length <= seam) return input;
  const output = context.createBuffer(input.numberOfChannels, length, input.sampleRate);
  for (let channel = 0; channel < input.numberOfChannels; channel++) {
    const from = input.getChannelData(channel);
    const to = output.getChannelData(channel);
    to.set(from.subarray(0, length));
    for (let i = 0; i < seam; i++) {
      const t = i / seam;
      to[i] = from[i] * Math.sqrt(t) + from[length + i] * Math.sqrt(1 - t);
    }
  }
  return output;
}

export const player = new Player();
