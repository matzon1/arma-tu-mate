import {
  canAddYerba,
  canDrink,
  canFillThermos,
  canPour,
  type Session,
  type SessionAction,
} from "@/domain/session";
import { FULL_FLOW, isOverMate, kettleFlow, MAX_POUR_RATE, packFlow, REACH, tiltToFlow } from "./flow";
import { sipAt } from "./sip";
import { isClosed, isOut, type Stopper } from "./stopper";
import type { Held, HeldAction } from "./types";

const GUARDS: Record<HeldAction, (session: Session) => boolean> = {
  pasarAlTermo: canFillThermos,
  echarYerba: canAddYerba,
  cebar: canPour,
  tomar: canDrink,
};

export const isAllowed = (action: HeldAction, session: Session) => GUARDS[action](session);

/** Con el termo a medio abrir no se vierte nada: ni agua, ni yerba. */
export const isStopperReady = (action: HeldAction, stopper: Stopper) =>
  action === "pasarAlTermo" ? isOut(stopper) : isClosed(stopper);

interface Hand {
  held: Held;
  session: Session;
  /** Cómo inclina y hacia dónde apunta el dedo. */
  tilt: number;
  aim: number;
}

interface Moment {
  /** Lo que sigue en la mano, o `null` si ya terminó. */
  held: Held | null;
  flow: number;
  /** Lo que le pasa a la mesa en este instante. */
  action?: SessionAction;
}

/** Qué hace, en estos segundos, lo que se tiene en la mano. */
export function handleHeld(hand: Hand, seconds: number): Moment {
  const held = { ...hand.held, elapsed: hand.held.elapsed + seconds };
  const sinceStart = held.elapsed - REACH[held.action];
  if (sinceStart < 0) return { held, flow: 0 };
  switch (held.action) {
    case "tomar":
      return drink({ ...hand, held }, sinceStart);
    case "cebar":
      return pour({ ...hand, held }, seconds);
    default:
      return tip({ ...hand, held }, held.action, sinceStart, seconds);
  }
}

/** De a sorbitos. */
function drink({ held, session }: Hand, sinceStart: number): Moment {
  const { isSucking, share } = sipAt(sinceStart);
  const left = share === 1 ? 0 : held.full * (1 - share);
  const flow = isSucking ? 0.6 : 0;
  if (left >= session.liquid) return { held, flow };
  return { held, flow, action: { type: "tomar", amount: session.liquid - left } };
}

/** La pava sobre el termo, o el paquete sobre el mate: salen solos hasta terminar. */
function tip(
  { held, session }: Hand,
  type: "pasarAlTermo" | "echarYerba",
  sinceStart: number,
  seconds: number,
): Moment {
  const strength =
    type === "pasarAlTermo"
      ? kettleFlow(sinceStart, session.kettleWater)
      : packFlow(sinceStart, 1 - session.yerba);
  return { held, flow: FULL_FLOW * strength, action: { type, seconds: seconds * strength } };
}

/** El termo o la jarra: con un toque sirve lo pedido; apretando, lo que diga el dedo. */
function pour({ held, tilt, aim }: Hand, seconds: number): Moment {
  const flow = tiltToFlow(tilt);
  const wanted = flow * MAX_POUR_RATE * seconds;
  const isAuto = held.mode === "auto";
  const amount = isAuto ? Math.min(wanted, held.remaining) : wanted;
  const remaining = held.remaining - amount;
  const action: SessionAction | undefined =
    amount > 0 ? { type: "cebar", amount, target: isOverMate(aim) ? "mate" : "mesa" } : undefined;
  if (isAuto && remaining <= 1e-6) return { held: null, flow: 0, action };
  return { held: { ...held, remaining }, flow, action };
}
