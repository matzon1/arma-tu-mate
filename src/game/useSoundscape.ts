"use client";

import { useEffect } from "react";
import { CUES, player, useSoundEnabled, type Cue, type LoopName } from "@/lib/audio";
import { stopperSounds } from "./stopper";
import { FULL_FLOW, REACH_SECONDS } from "./flow";
import { useGame } from "./store";
import { SIP_MOMENTS, SIPS } from "./sip";
import { strawSounds } from "./straw";
import { crossed } from "./timeline";

type Mix = Partial<Record<LoopName, number>>;
type State = ReturnType<typeof useGame.getState>;
type Snapshot = Pick<State, "session" | "held" | "flow" | "station">;
type Moment = Snapshot & Pick<State, "stopper" | "straw">;

/** Cada chupada suena apenas distinta de la anterior. */
const SIP_RATES = [1, 0.94, 1.05];

/** Qué se escucha en cada momento. */
export function soundsFor({ session, held, flow, station }: Snapshot): Mix {
  if (station !== "mesa") return {};
  const mix: Mix = {};
  if (session.kettleStatus === "calentando") {
    const heat = session.waterTemperature / 90;
    mix.pava = 0.25 + 0.55 * heat;
    if (heat > 0.65) mix.hervor = (heat - 0.65) * 1.4;
  }
  if (!held || flow === 0) return mix;
  switch (held.action) {
    case "pasarAlTermo":
      mix["agua-caliente"] = 0.2 + 0.6 * flow;
      break;
    case "echarYerba":
      mix.yerba = 0.65 * Math.sqrt(flow / FULL_FLOW);
      break;
    case "cebar":
      mix[session.preparation === "terere" ? "jugo" : "cebada"] = 0.3 + 0.7 * flow;
  }
  return mix;
}

/** Las chupadas que empiezan entre un cuadro y el siguiente. La última es el ruidito del final. */
function sipSounds({ held: before }: Snapshot, { held }: Snapshot): Cue[] {
  if (held?.action !== "tomar") return [];
  const since = (elapsed: number) => elapsed - REACH_SECONDS;
  const last = { elapsed: before ? since(before.elapsed) : 0, isSame: before?.action === "tomar" };
  return crossed(last, { elapsed: since(held.elapsed) }, SIP_MOMENTS).map(({ index }) => ({
    name: index === SIPS - 1 ? "ruidito" : "sorbo",
    level: 0.9,
    rate: SIP_RATES[index],
  }));
}

/** Ruidos sueltos: la pava que corta, la rosca del termo, la bombilla que entra. */
export function cuesFor(before: Moment, now: Moment): Cue[] {
  if (now.station !== "mesa" || before.station !== "mesa") return [];
  const cues: Cue[] = stopperSounds(before.stopper, now.stopper).map((name) => ({ name, level: 0.9 }));
  const { session: old } = before;
  const { session } = now;
  if (old.kettleStatus === "calentando" && session.kettleStatus === "lista")
    cues.push({ name: "corte", level: 0.85 });
  for (const { name, rate } of strawSounds(before.straw, now.straw)) cues.push({ name, rate, level: 0.8 });
  return [...cues, ...sipSounds(before, now)];
}

/** Une el estado del juego con las grabaciones. */
export function useSoundscape() {
  const isEnabled = useSoundEnabled();

  useEffect(() => {
    let last = "";
    const play = (mix: Mix) => {
      // Se redondea para no tocar el volumen en cada cuadro.
      const rounded = Object.fromEntries(
        Object.entries(mix).map(([name, level]) => [name, Math.round(level * 20) / 20]),
      );
      const key = JSON.stringify(rounded);
      if (key === last) return;
      last = key;
      player.mix(rounded);
    };
    const update = () => play(isEnabled && !document.hidden ? soundsFor(useGame.getState()) : {});
    const onVisibility = () => {
      // Con la pestaña oculta no corre el tiempo: se suelta lo que se tenía agarrado.
      if (document.hidden) {
        useGame.getState().stop();
        player.silence();
      }
      update();
    };
    update();
    const unsubscribe = useGame.subscribe((now, before) => {
      update();
      if (before.station === "mesa" && now.station !== "mesa") player.silence();
      if (!isEnabled || document.hidden) return;
      // Con la pava prendida ya hubo un toque: el navegador deja preparar el audio.
      if (now.session.kettleStatus === "calentando" && before.session.kettleStatus !== "calentando")
        player.preload(CUES);
      cuesFor(before, now).forEach((cue) => player.play(cue));
    });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      player.silence();
    };
  }, [isEnabled]);
}
