import { describe, expect, it } from "vitest";
import {
  BRIM,
  canDrink,
  canPour,
  createSession,
  flooding,
  isReservoirEmpty,
  isYerbaWashed,
  OVERFLOW_LIMIT,
  RESERVOIR_CAPACITY,
  sessionReducer,
  SPILL_LIMIT,
  yerbaFreshness,
  type Session,
  type SessionAction,
  type Temperature,
  startOver,
  type YerbaShape,
} from ".";

const run = (session: Session, ...actions: SessionAction[]) =>
  actions.reduce(sessionReducer, session);

const ready = (
  temperature: Temperature = 80,
  shape: YerbaShape = "montanita",
) =>
  run(
    createSession("cebado"),
    { type: "elegirTemperatura", temperature },
    { type: "encenderPava" },
    { type: "calentar", seconds: 60 },
    { type: "pasarAlTermo", seconds: 60 },
    { type: "echarYerba", seconds: 60 },
    { type: "terminarYerba" },
    { type: "elegirForma", shape },
    { type: "terminarForma" },
  );

/** Avanza en pasos de un cuadro, como en el juego. */
function repeat(session: Session, type: "cebar" | "tomar") {
  const can = type === "cebar" ? (s: Session) => canPour(s) && s.liquid < 1 : canDrink;
  let next = session;
  for (let i = 0; can(next); i++) {
    if (i > 10_000) throw new Error(`"${type}" no termina nunca`);
    next = sessionReducer(
      next,
      type === "cebar"
        ? { type, amount: Math.min(0.01, 1 - next.liquid) }
        : { type, amount: 0.005 },
    );
  }
  return next;
}
const drinkOne = (s: Session) => repeat(repeat(s, "cebar"), "tomar");

describe("preparar el mate", () => {
  it("no enciende la pava sin elegir temperatura", () => {
    const s = run(createSession("cebado"), { type: "encenderPava" });
    expect(s.kettleStatus).toBe("apagada");
  });

  it.each([70, 80, 90] as const)("corta justo en %i grados", (temperature) => {
    const s = run(
      createSession("cebado"),
      { type: "elegirTemperatura", temperature },
      { type: "encenderPava" },
      { type: "calentar", seconds: 60 },
    );
    expect(s.waterTemperature).toBe(temperature);
    expect(s.kettleStatus).toBe("lista");
  });

  it("no deja cambiar la temperatura con la pava encendida", () => {
    const s = run(
      createSession("cebado"),
      { type: "elegirTemperatura", temperature: 70 },
      { type: "encenderPava" },
      { type: "elegirTemperatura", temperature: 90 },
    );
    expect(s.temperature).toBe(70);
  });

  it("no avanza con poca yerba ni se pasa del borde", () => {
    const base: Session = { ...createSession("cebado"), phase: "yerba" };
    const poca = run(
      base,
      { type: "echarYerba", seconds: 0.5 },
      { type: "terminarYerba" },
    );
    expect(poca.phase).toBe("yerba");
    expect(run(base, { type: "echarYerba", seconds: 99 }).yerba).toBe(1);
  });

  it("no avanza sin decidir la montañita", () => {
    const base: Session = { ...createSession("cebado"), phase: "forma" };
    expect(run(base, { type: "terminarForma" }).phase).toBe("forma");
  });
});

describe("otra mesa con la misma agua", () => {
  it("conserva el agua caliente del termo y pide yerba nueva", () => {
    const next = startOver(drinkOne(ready(90)), "cebado");
    expect(next).toMatchObject({ phase: "yerba", temperature: 90, yerba: 0, shape: null, matesDrunk: 0 });
    expect(next.reservoir).toBeCloseTo(RESERVOIR_CAPACITY.cebado - 1);
  });

  it("sin agua caliente, o si se pasa al tereré, arranca de cero", () => {
    expect(startOver(createSession("cebado"), "cebado").phase).toBe("calentar");
    expect(startOver({ ...ready(), reservoir: 0 }, "cebado").phase).toBe("calentar");
    expect(startOver(ready(), "terere")).toEqual(createSession("terere"));
    expect(startOver(createSession("terere"), "cebado")).toEqual(createSession("cebado"));
  });
});

describe("cebar y tomar", () => {
  it("el agua pasa de la pava al termo y recién ahí sigue la yerba", () => {
    const hot = run(
      createSession("cebado"),
      { type: "elegirTemperatura", temperature: 80 },
      { type: "encenderPava" },
      { type: "calentar", seconds: 60 },
    );
    expect(hot).toMatchObject({ phase: "termo", reservoir: 0, kettleWater: 1 });
    const half = run(hot, { type: "pasarAlTermo", seconds: 1 });
    expect(half.phase).toBe("termo");
    expect(half.reservoir).toBeCloseTo(RESERVOIR_CAPACITY.cebado * (1 - half.kettleWater));
    const full = run(half, { type: "pasarAlTermo", seconds: 60 });
    expect(full).toMatchObject({ phase: "yerba", reservoir: RESERVOIR_CAPACITY.cebado, kettleWater: 0 });
  });

  it("sirve la cantidad pedida", () => {
    const s = run(ready(), { type: "cebar", amount: 0.4 });
    expect(s.liquid).toBeCloseTo(0.4);
    expect(s.reservoir).toBeCloseTo(RESERVOIR_CAPACITY.cebado - 0.4);
  });

  it("llena, vacía y cuenta un mate", () => {
    const full = repeat(ready(), "cebar");
    expect(full.liquid).toBe(1);
    const empty = repeat(full, "tomar");
    expect(empty.liquid).toBe(0);
    expect(empty.matesDrunk).toBe(1);
  });

  it("no se puede tomar un mate vacío", () => {
    const s = ready();
    expect(run(s, { type: "tomar", amount: 1 })).toBe(s);
  });

  it("el termo rinde veinte mates y vuelve a calentar sin perder la yerba", () => {
    let s = ready();
    for (let i = 0; i < 20; i++) s = drinkOne(s);
    expect(isReservoirEmpty(s)).toBe(true);
    expect(s.matesDrunk).toBe(20);

    s = run(
      s,
      { type: "rellenar" },
      { type: "elegirTemperatura", temperature: 70 },
      { type: "encenderPava" },
      { type: "calentar", seconds: 60 },
      { type: "pasarAlTermo", seconds: 60 },
    );
    expect(s.phase).toBe("cebar");
    expect(s.shape).toBe("montanita");
    expect(canPour(s)).toBe(true);
  });

  it("la yerba se lava antes con más calor y sin montañita", () => {
    const suave = yerbaFreshness(drinkOne(ready(70)));
    const caliente = yerbaFreshness(drinkOne(ready(90)));
    const plana = yerbaFreshness(drinkOne(ready(90, "plana")));
    expect(suave).toBeGreaterThan(caliente);
    expect(caliente).toBeGreaterThan(plana);
  });

  it("recalentar a menos grados no revive una yerba lavada", () => {
    let s = ready(90);
    for (let i = 0; i < 20; i++) s = drinkOne(s);
    expect(isYerbaWashed(s)).toBe(true);
    s = run(
      s,
      { type: "rellenar" },
      { type: "elegirTemperatura", temperature: 70 },
    );
    expect(isYerbaWashed(s)).toBe(true);
  });

  it("al cambiar la yerba conserva el agua y los mates tomados", () => {
    let s = ready(90, "plana");
    while (!isYerbaWashed(s)) s = drinkOne(s);
    const nueva = run(s, { type: "cambiarYerba" });
    expect(nueva).toMatchObject({
      phase: "yerba",
      yerba: 0,
      shape: null,
      reservoir: s.reservoir,
      matesDrunk: s.matesDrunk,
    });
    expect(yerbaFreshness(nueva)).toBe(1);
  });
});

describe("pasarse y derramar", () => {
  it("con agua de más todavía se puede tomar, pero la yerba se gasta", () => {
    const s = run(ready(), { type: "cebar", amount: 1.3 });
    expect(flooding(s)).toBeCloseTo(0.5);
    expect(s).toMatchObject({ failure: null, spilled: 0 });
    expect(canDrink(s)).toBe(true);
    expect(s.yerbaWear).toBeGreaterThan(0);
  });

  it("al desbordar se lava la yerba y no se puede seguir", () => {
    const justo = run(ready(), { type: "cebar", amount: BRIM });
    expect(justo.failure).toBeNull();
    const s = run(justo, { type: "cebar", amount: OVERFLOW_LIMIT });
    expect(s).toMatchObject({ failure: "lavado", liquid: BRIM, yerbaWear: 1 });
    expect(s.spilled).toBeCloseTo(OVERFLOW_LIMIT);
    expect(canPour(s) || canDrink(s)).toBe(false);
  });

  it("derramar en la mesa gasta agua, no llena el mate y al final falla", () => {
    const poco = run(ready(), { type: "cebar", amount: 0.5, target: "mesa" });
    expect(poco).toMatchObject({ liquid: 0, spilled: 0.5, failure: null });
    expect(poco.reservoir).toBeCloseTo(RESERVOIR_CAPACITY.cebado - 0.5);
    const s = run(poco, { type: "cebar", amount: SPILL_LIMIT, target: "mesa" });
    expect(s.failure).toBe("derrame");
  });

  it("no se derrama más de lo que queda en el termo", () => {
    const s = run({ ...ready(), reservoir: 0.2 }, { type: "cebar", amount: 9, target: "mesa" });
    expect(s).toMatchObject({ reservoir: 0, spilled: 0.2 });
  });

  it("volver a intentar deja la mesa seca, yerba por poner y el termo lleno", () => {
    const s = run(ready(70), { type: "cebar", amount: 9 }, { type: "reintentar" });
    expect(s).toMatchObject({
      failure: null, spilled: 0, overflowed: 0, phase: "yerba", yerba: 0, liquid: 0,
      yerbaWear: 0, temperature: 70, reservoir: RESERVOIR_CAPACITY.cebado,
    });
  });

  it("el tereré vuelve armado y con la jarra llena", () => {
    const s = run(createSession("terere"), { type: "cebar", amount: 9 });
    expect(s.failure).toBe("lavado");
    expect(run(s, { type: "reintentar" })).toEqual(createSession("terere"));
  });

  it("sin haber fallado, reintentar no hace nada", () => {
    const s = ready();
    expect(run(s, { type: "reintentar" })).toBe(s);
  });
});

describe("tereré", () => {
  it("arranca armado, listo para cebar", () => {
    const s = createSession("terere");
    expect(s.phase).toBe("cebar");
    expect(canPour(s)).toBe(true);
    expect(drinkOne(s).matesDrunk).toBe(1);
  });

  it("rellena la jarra sin pasar por la pava", () => {
    let s = createSession("terere");
    for (let i = 0; i < 10; i++) s = drinkOne(s);
    expect(isReservoirEmpty(s)).toBe(true);
    s = run(s, { type: "rellenar" });
    expect(s.phase).toBe("cebar");
    expect(canPour(s)).toBe(true);
  });
});
