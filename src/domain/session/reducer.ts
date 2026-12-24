import type { Preparation } from "@/domain/catalog";
import {
  AMBIENT_TEMPERATURE,
  BRIM,
  FLOOD_WEAR,
  HEATING_RATE,
  OVERFLOW_LIMIT,
  RESERVOIR_CAPACITY,
  SPILL_LIMIT,
  TRANSFER_RATE,
  YERBA_RATE,
} from "./constants";
import {
  canAddYerba,
  canDrink,
  canFillThermos,
  canFinishShape,
  canFinishYerba,
  canPour,
  canTurnOnKettle,
  yerbaLife,
} from "./selectors";
import type { Session, SessionAction } from "./types";

const EPSILON = 1e-6;

/** Evita que restas en punto flotante dejen gotas imposibles de tomar. */
const drain = (value: number, amount: number) =>
  value - amount < EPSILON ? 0 : value - amount;

const fill = (value: number, amount: number, top = 1) =>
  value + amount > top - EPSILON ? top : value + amount;

const CLEAN = { overflowed: 0, spilled: 0, failure: null } as const;

export function createSession(preparation: Preparation): Session {
  const isTerere = preparation === "terere";
  return {
    preparation,
    phase: isTerere ? "cebar" : "calentar",
    temperature: null,
    kettleStatus: "apagada",
    waterTemperature: AMBIENT_TEMPERATURE,
    yerba: isTerere ? 1 : 0,
    shape: isTerere ? "plana" : null,
    kettleWater: 1,
    reservoir: isTerere ? RESERVOIR_CAPACITY.terere : 0,
    liquid: 0,
    matesDrunk: 0,
    yerbaWear: 0,
    ...CLEAN,
  };
}

/**
 * Un mate recién cebado, para mostrarlo. La pava figura sin prender: quien quiera probar lo
 * mismo empieza de cero.
 */
export function servedSession(
  preparation: Preparation,
  { temperature, shape, liquid }: Pick<Session, "temperature" | "shape" | "liquid">,
): Session {
  const fresh = createSession(preparation);
  return {
    ...fresh,
    phase: "cebar",
    temperature,
    waterTemperature: temperature ?? fresh.waterTemperature,
    yerba: 1,
    shape: shape ?? fresh.shape,
    liquid,
    reservoir: RESERVOIR_CAPACITY[preparation] - liquid,
  };
}

/**
 * Otra yerba u otro mate con la misma agua: si ya se calentó, no hay que volver a la pava.
 * Sigue por donde iba el termo: a medio llenar, o lleno y a echar yerba.
 */
export function startOver(last: Session, preparation: Preparation): Session {
  const isHot = last.kettleStatus === "lista" && last.phase !== "calentar";
  if (preparation !== "cebado" || last.preparation !== "cebado" || !isHot) return createSession(preparation);
  if (last.phase !== "termo" && last.reservoir === 0) return createSession(preparation);
  return { ...refresh(last), phase: last.phase === "termo" ? "termo" : "yerba", matesDrunk: 0 };
}

/** Yerba nueva en el mate y la mesa seca; el tereré ya viene armado. */
function refresh(s: Session): Session {
  const isTerere = s.preparation === "terere";
  return {
    ...s,
    ...CLEAN,
    phase: isTerere ? "cebar" : "yerba",
    yerba: isTerere ? 1 : 0,
    shape: isTerere ? "plana" : null,
    liquid: 0,
    yerbaWear: 0,
  };
}

/** Lo que no entra en el mate desborda, y pasarse de agua lava la yerba. */
function pourInMate(s: Session, poured: number): Session {
  const liquid = fill(s.liquid, Math.min(poured, BRIM - s.liquid), BRIM);
  const over = Math.max(0, s.liquid + poured - BRIM);
  const flood = Math.max(0, liquid - 1) - Math.max(0, s.liquid - 1);
  const overflowed = s.overflowed + over;
  const isFailed = overflowed >= OVERFLOW_LIMIT;
  return {
    ...s,
    liquid,
    overflowed,
    spilled: s.spilled + over,
    yerbaWear: isFailed ? 1 : fill(s.yerbaWear, flood * FLOOD_WEAR),
    failure: isFailed ? "lavado" : null,
  };
}

function pourOnTable(s: Session, poured: number): Session {
  const spilled = s.spilled + poured;
  return { ...s, spilled, failure: spilled >= SPILL_LIMIT ? "derrame" : null };
}

/** Las acciones que no corresponden al estado actual se ignoran. */
export function sessionReducer(s: Session, action: SessionAction): Session {
  switch (action.type) {
    case "elegirTemperatura":
      if (s.phase !== "calentar" || s.kettleStatus !== "apagada") return s;
      return { ...s, temperature: action.temperature };

    case "encenderPava":
      return canTurnOnKettle(s) ? { ...s, kettleStatus: "calentando" } : s;

    case "calentar": {
      if (s.kettleStatus !== "calentando" || s.temperature === null) return s;
      const next = s.waterTemperature + HEATING_RATE * action.seconds;
      return next >= s.temperature
        ? { ...s, waterTemperature: s.temperature, kettleStatus: "lista", phase: "termo" }
        : { ...s, waterTemperature: next };
    }

    case "pasarAlTermo": {
      if (!canFillThermos(s)) return s;
      const kettleWater = drain(s.kettleWater, TRANSFER_RATE * action.seconds);
      const capacity = RESERVOIR_CAPACITY[s.preparation];
      const reservoir = capacity * (1 - kettleWater);
      if (kettleWater > 0) return { ...s, kettleWater, reservoir };
      // Si solo recargó el termo, la yerba ya está armada y vuelve a cebar.
      return {
        ...s,
        kettleWater,
        reservoir: capacity,
        phase: s.shape === null ? "yerba" : "cebar",
      };
    }

    case "echarYerba":
      if (!canAddYerba(s)) return s;
      return { ...s, yerba: fill(s.yerba, YERBA_RATE * action.seconds) };

    case "terminarYerba":
      return canFinishYerba(s) ? { ...s, phase: "forma" } : s;

    case "elegirForma":
      return s.phase === "forma" ? { ...s, shape: action.shape } : s;

    case "terminarForma":
      return canFinishShape(s) ? { ...s, phase: "cebar" } : s;

    case "cebar": {
      if (!canPour(s)) return s;
      const poured = Math.min(action.amount, s.reservoir);
      const next = { ...s, reservoir: drain(s.reservoir, poured) };
      return action.target === "mesa" ? pourOnTable(next, poured) : pourInMate(next, poured);
    }

    case "tomar": {
      if (!canDrink(s)) return s;
      const liquid = drain(s.liquid, action.amount);
      return {
        ...s,
        liquid,
        // Se acumula en cada trago: recalentar el agua no revive la yerba.
        yerbaWear: fill(s.yerbaWear, (s.liquid - liquid) / yerbaLife(s)),
        matesDrunk: liquid === 0 ? s.matesDrunk + 1 : s.matesDrunk,
      };
    }

    case "rellenar": {
      if (s.phase !== "cebar" || s.failure) return s;
      if (s.preparation === "terere") {
        return { ...s, reservoir: RESERVOIR_CAPACITY.terere };
      }
      return {
        ...s,
        reservoir: 0,
        kettleWater: 1,
        phase: "calentar",
        temperature: null,
        kettleStatus: "apagada",
        waterTemperature: AMBIENT_TEMPERATURE,
      };
    }

    case "cambiarYerba":
      return s.phase === "cebar" && !s.failure ? refresh(s) : s;

    case "reintentar":
      // El agua se repone caliente: volver a intentar no manda de nuevo a la pava.
      return s.failure ? { ...refresh(s), reservoir: RESERVOIR_CAPACITY[s.preparation] } : s;
  }
}
