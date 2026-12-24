import { create } from "zustand";
import { findYerba, type CountryId, type MateId, type Preparation, type YerbaId } from "@/domain/catalog";
import type { Preset } from "@/domain/recipe";
import {
  createSession,
  servedSession,
  sessionReducer,
  startOver,
  VESSEL_ML,
  type Session,
  type SessionAction,
} from "@/domain/session";
import { AIM_RANGE, REST_TILT } from "./flow";
import { handleHeld, isAllowed, isStopperReady } from "./held";
import { CLOSED, turnStopper, type Stopper } from "./stopper";
import { moveStraw, settledStraw, STRAW_OUT, strawFor, type Straw } from "./straw";
import { isAtTable, type Held, type HeldAction, type Station, type Subject, type Target } from "./types";

interface GameState {
  /** La escena terminó de cargar. */
  isReady: boolean;
  station: Station;
  mateId: MateId | null;
  yerbaId: YerbaId | null;
  countryId: CountryId;
  subject: Subject;
  /** Sobre qué está el mouse, en la escena o en las listas. */
  pointed: Target | null;
  session: Session;
  /** El tapón del termo, que se toma su tiempo para abrir y para cerrar. */
  stopper: Stopper;
  /** La bombilla del mate elegido, que se clava o arma la montañita. */
  straw: Straw;
  held: Held | null;
  /** Inclinación del termo o la jarra, de 0 a 1. La elige el dedo. */
  tilt: number;
  /** Metros que el chorro se corre del centro del mate. Lejos, cae en la mesa. */
  aim: number;
  /** Caudal actual, de 0 a 1: chorro, sonido y yerba que cae. */
  flow: number;
  /** Mililitros que sirve un toque. */
  servingMl: number;
  /** Lo que recomendó quien compartió el mate: queda elegido de entrada. */
  preset: Preset | null;

  goTo: (
    place: Partial<Pick<GameState, "station" | "mateId" | "yerbaId" | "countryId" | "preset">>,
  ) => void;
  dispatch: (action: SessionAction) => void;
  look: (subject: Subject) => void;
  point: (target: Target) => void;
  unpoint: (target: Target) => void;
  setServingMl: (ml: number) => void;
  setTilt: (tilt: number) => void;
  setAim: (aim: number) => void;
  press: (action: HeldAction) => void;
  release: () => void;
  stop: () => void;
  advance: (seconds: number) => void;
}

/** Por debajo de esto fue un toque y no un "mantener apretado". */
const TAP_SECONDS = 0.28;
/** Mililitros con los que arranca el control de cantidad. */
const USUAL_SERVING: Record<Preparation, number> = { cebado: 40, terere: 60 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** El termo se abre para llenarlo y se cierra apenas está lleno. */
function moveStopper(stopper: Stopper, session: Session): Stopper {
  const goal = session.phase === "termo" ? "afuera" : "puesto";
  return goal === stopper.goal ? stopper : { goal, elapsed: 0 };
}

/** Mesa recién puesta. Si en el termo quedó agua caliente, se aprovecha. */
function newTable(last: Session, preparation: Preparation, preset: Preset | null) {
  const wanted = preset?.temperature ?? null;
  const reused = startOver(last, preparation);
  const isRight = wanted === null || wanted === reused.temperature;
  const session = isRight ? reused : { ...createSession(preparation), temperature: wanted };
  return {
    session,
    stopper: moveStopper(CLOSED, session),
    straw: strawFor(STRAW_OUT, session.shape),
    servingMl: preset?.servingMl ?? USUAL_SERVING[preparation],
    preset,
  };
}

/** La mesa de un amigo: el mate armado y cebado como lo tomó. */
function servedTable(preparation: Preparation, preset: Preset) {
  const { temperature, shape, servingMl } = preset;
  const liquid = Math.min(1, servingMl / VESSEL_ML[preparation]);
  const session = servedSession(preparation, { temperature, shape, liquid });
  return { session, stopper: CLOSED, straw: settledStraw(session.shape ?? "plana"), servingMl, preset };
}

export const useGame = create<GameState>()((set, get) => ({
  isReady: false,
  station: "mates",
  mateId: null,
  yerbaId: null,
  countryId: "argentina",
  subject: "mate",
  pointed: null,
  session: createSession("cebado"),
  stopper: CLOSED,
  straw: STRAW_OUT,
  held: null,
  tilt: REST_TILT,
  aim: 0,
  flow: 0,
  servingMl: USUAL_SERVING.cebado,
  preset: null,

  goTo: (place) => {
    const { station, countryId, session } = get();
    const { mateId, yerbaId } = { ...get(), ...place };
    const preset = place.preset ?? null;
    const isNewTable =
      place.station !== undefined &&
      isAtTable(place.station) &&
      (station !== place.station || mateId !== get().mateId || yerbaId !== get().yerbaId);
    // Al volver de mirar una yerba, el estante sigue en el país donde estaba.
    const isBackAtShelf =
      place.station === "yerbas" &&
      mateId === get().mateId &&
      ["yerbas", "yerba", "mesa"].includes(station);
    const preparation = findYerba(yerbaId ?? "")?.preparation ?? "cebado";
    set({
      ...place,
      ...(isBackAtShelf && { countryId }),
      subject: "mate",
      // Al moverse la cámara, lo que estaba bajo el mouse ya no está ahí.
      pointed: place.station && place.station !== station ? null : get().pointed,
      held: null,
      flow: 0,
      ...(isNewTable &&
        (place.station === "invitacion" && preset
          ? servedTable(preparation, preset)
          : newTable(session, preparation, preset))),
    });
  },

  dispatch: (action) =>
    set(({ session, stopper, straw, preset }) => {
      let next = sessionReducer(session, action);
      if (next.phase === "forma" && session.phase !== "forma" && preset?.shape)
        next = sessionReducer(next, { type: "elegirForma", shape: preset.shape });
      return {
        session: next,
        stopper: moveStopper(stopper, next),
        straw: next.shape === session.shape ? straw : strawFor(straw, next.shape),
      };
    }),
  look: (subject) => set({ subject }),
  point: (pointed) => set({ pointed }),
  unpoint: (target) => set(({ pointed }) => (pointed === target ? { pointed: null } : {})),
  setServingMl: (servingMl) => set({ servingMl }),
  setTilt: (tilt) => set({ tilt: clamp(tilt, 0, 1) }),
  setAim: (aim) => set({ aim: clamp(aim, ...AIM_RANGE) }),

  press: (action) => {
    const { held, session, stopper, servingMl, stop } = get();
    if (held?.action === action) return stop();
    if (!isAllowed(action, session)) return;
    // Al llenar el termo se puede pedir antes de tiempo: espera a que salga el tapón.
    if (action !== "pasarAlTermo" && !isStopperReady(action, stopper)) return;
    set({
      flow: 0,
      tilt: REST_TILT,
      aim: 0,
      held: {
        action,
        mode: "pressed",
        elapsed: 0,
        remaining: servingMl / VESSEL_ML[session.preparation],
        full: session.liquid,
      },
    });
  },

  release: () => {
    const { held, stop } = get();
    if (held?.mode !== "pressed") return;
    if (held.elapsed < TAP_SECONDS) set({ held: { ...held, mode: "auto" } });
    else stop();
  },

  stop: () => set({ held: null, flow: 0 }),

  /** Un cuadro: pasa el tiempo para el agua, el tapón, la bombilla y lo que haya en la mano. */
  advance: (seconds) => {
    const { session, stopper, straw, held, tilt, aim, dispatch, stop } = get();
    if (straw.elapsed < Infinity) set({ straw: moveStraw(straw, seconds) });
    if (session.kettleStatus === "calentando") dispatch({ type: "calentar", seconds });
    else if (stopper.elapsed < Infinity) set({ stopper: turnStopper(stopper, seconds) });
    if (!held) return;
    if (!isAllowed(held.action, session)) return stop();
    if (!isStopperReady(held.action, stopper)) return;
    const { action, ...next } = handleHeld({ held, session, tilt, aim }, seconds);
    if (action) dispatch(action);
    set(next);
  },
}));
