import { beforeEach, describe, expect, it } from "vitest";
import { RESERVOIR_CAPACITY, VESSEL_ML } from "@/domain/session";
import { SIP_PERIOD, SIP_SECONDS, SIPS } from "./sip";
import { KETTLE_REACH_SECONDS, MOUTH_REACH, PACK_REACH_SECONDS, REACH_SECONDS, tiltToFlow } from "./flow";
import { useGame } from "./store";
import { SCRIPTS } from "./stopper";
import { isStrawIn } from "./straw";
import { cuesFor, soundsFor } from "./useSoundscape";

const game = () => useGame.getState();
const pass = (seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) game().advance(1 / 60);
};

beforeEach(() => {
  game().goTo({ station: "mates" });
  game().goTo({ station: "mesa", mateId: "terere", yerbaId: "terere-paraguayo" });
});

describe("agarrar la jarra o el termo", () => {
  it.each([10, 45, 100])("un toque sirve justo los %i ml elegidos", (ml) => {
    game().setServingMl(ml);
    game().press("cebar");
    game().release();
    pass(15);
    expect(game().session.liquid * VESSEL_ML.terere).toBeCloseTo(ml, 3);
    expect(game().held).toBeNull();
  });

  it("mantener apretado sirve hasta que se suelta", () => {
    game().press("cebar");
    pass(REACH_SECONDS + 0.5);
    const served = game().session.liquid;
    expect(served).toBeGreaterThan(0);
    game().release();
    pass(1);
    expect(game().session.liquid).toBe(served);
  });

  it("más inclinación, más caudal; derecho no sale nada", () => {
    expect(tiltToFlow(0)).toBe(0);
    expect(tiltToFlow(0.9)).toBeGreaterThan(tiltToFlow(0.4));
  });

  it("no se puede tomar de un vaso vacío", () => {
    game().press("tomar");
    expect(game().held).toBeNull();
  });
});

describe("pasarse y derramar", () => {
  it("si no se suelta a tiempo, desborda y falla solo", () => {
    game().press("cebar");
    pass(20);
    expect(game().session.failure).toBe("lavado");
    expect(game().held).toBeNull();
  });

  it("corriendo la jarra del vaso, el jugo va a la mesa", () => {
    game().press("cebar");
    game().setAim(MOUTH_REACH + 0.05);
    pass(REACH_SECONDS + 1);
    expect(game().session).toMatchObject({ liquid: 0, failure: null });
    expect(game().session.spilled).toBeGreaterThan(0);
    pass(20);
    expect(game().session.failure).toBe("derrame");
    game().dispatch({ type: "reintentar" });
    game().press("cebar");
    expect(game().aim).toBe(0);
  });
});

describe("termo", () => {
  const heat = () => {
    game().goTo({ station: "mesa", mateId: "argentino", yerbaId: "taragui" });
    game().dispatch({ type: "elegirTemperatura", temperature: 70 });
    game().dispatch({ type: "encenderPava" });
    while (game().session.phase === "calentar") pass(1 / 60);
  };

  it("si se pide el agua antes de tiempo, espera a que salga el tapón", () => {
    heat();
    game().press("pasarAlTermo");
    game().release();
    pass(SCRIPTS.afuera.seconds - 0.1);
    expect(game()).toMatchObject({ flow: 0, held: { action: "pasarAlTermo", elapsed: 0 } });
    pass(KETTLE_REACH_SECONDS + 0.5);
    expect(game().session.reservoir).toBeGreaterThan(0);
  });

  it("no se echa yerba hasta que el tapón quedó enroscado", () => {
    heat();
    pass(SCRIPTS.afuera.seconds + 0.1);
    game().press("pasarAlTermo");
    game().release();
    while (game().session.phase === "termo") pass(1 / 60);
    pass(0.1);
    expect(game().stopper.goal).toBe("puesto");
    game().press("echarYerba");
    expect(game().held).toBeNull();
    pass(SCRIPTS.puesto.seconds + 0.1);
    game().press("echarYerba");
    expect(game().held?.action).toBe("echarYerba");
  });

  /** Con el agua en el termo y el tapón puesto. */
  const fill = () => {
    heat();
    game().dispatch({ type: "pasarAlTermo", seconds: 9 });
    pass(SCRIPTS.puesto.seconds + 0.1);
  };

  it("cambiar de yerba o de mate no obliga a calentar el agua otra vez", () => {
    fill();
    game().dispatch({ type: "echarYerba", seconds: 9 });
    game().dispatch({ type: "terminarYerba" });
    game().dispatch({ type: "elegirForma", shape: "plana" });
    game().dispatch({ type: "terminarForma" });
    game().dispatch({ type: "cebar", amount: 1 });
    game().dispatch({ type: "tomar", amount: 1 });
    game().goTo({ station: "yerbas", mateId: "argentino" });
    game().goTo({ station: "mesa", mateId: "camionero", yerbaId: "baldo" });
    expect(game().session).toMatchObject({
      phase: "yerba", temperature: 70, reservoir: RESERVOIR_CAPACITY.cebado - 1, yerba: 0, shape: null, liquid: 0, matesDrunk: 0,
    });
    expect(game().straw.move).toBe("afuera");
    // Y se puede seguir: el termo está cerrado y listo.
    game().press("echarYerba");
    pass(PACK_REACH_SECONDS + 0.5);
    expect(game().session.yerba).toBeGreaterThan(0);
  });

  it("con el agua caliente todavía en la pava, sigue por el termo", () => {
    heat();
    game().goTo({ station: "yerbas", mateId: "argentino" });
    game().goTo({ station: "mesa", mateId: "argentino", yerbaId: "union" });
    expect(game()).toMatchObject({ session: { phase: "termo", kettleStatus: "lista" }, stopper: { goal: "afuera" } });
  });

  it("si la invitación pide otra temperatura, sí se calienta de nuevo", () => {
    fill();
    const preset = { shape: "plana", servingMl: 35 } as const;
    game().goTo({ station: "mesa", yerbaId: "baldo", preset: { ...preset, temperature: 70 } });
    expect(game().session.phase).toBe("yerba");
    game().goTo({ station: "mesa", yerbaId: "canarias", preset: { ...preset, temperature: 90 } });
    expect(game().session).toMatchObject({ phase: "calentar", temperature: 90, reservoir: 0 });
  });

  it("la pava corta una sola vez, y después se oye la rosca", () => {
    const heard: string[] = [];
    const stop = useGame.subscribe((now, before) => heard.push(...cuesFor(before, now).map((cue) => cue.name)));
    heat();
    pass(5);
    stop();
    expect(heard).toEqual(["corte", "desenrosque", "tapon-sale", "tapon-apoya"]);
  });
});

describe("elección compartida", () => {
  const preset = { temperature: 70, shape: "montanita", servingMl: 35 } as const;
  const invite = () => game().goTo({ station: "invitacion", mateId: "argentino", yerbaId: "baldo", preset });

  it("el amigo ve el mate ya armado y cebado, con la bombilla puesta", () => {
    invite();
    expect(game().session).toMatchObject({ phase: "cebar", yerba: 1, shape: "montanita", temperature: 70 });
    expect(game().session.liquid * VESSEL_ML.cebado).toBeCloseTo(35);
    expect(isStrawIn(game().straw)).toBe(true);
    pass(2);
    expect(game().held).toBeNull();
  });

  it("aunque hayan pedido de más, en la invitación no rebalsa", () => {
    game().goTo({ station: "invitacion", mateId: "argentino", yerbaId: "baldo", preset: { ...preset, servingMl: 100 } });
    expect(game().session).toMatchObject({ liquid: 1, spilled: 0, failure: null });
  });

  it("al aceptar, empieza de cero con lo mismo elegido", () => {
    invite();
    game().goTo({ station: "mesa", mateId: "argentino", yerbaId: "baldo", preset });
    expect(game()).toMatchObject({
      servingMl: 35, straw: { move: "afuera" },
      session: { phase: "calentar", temperature: 70, yerba: 0, liquid: 0 },
    });
  });

  it("si prefiere armar otro, el agua del amigo no cuenta como caliente", () => {
    invite();
    game().goTo({ station: "mates" });
    game().goTo({ station: "mesa", mateId: "camionero", yerbaId: "canarias" });
    expect(game()).toMatchObject({ preset: null, session: { phase: "calentar", temperature: null, reservoir: 0 } });
  });

  it("el tereré también llega servido", () => {
    game().goTo({
      station: "invitacion", mateId: "terere", yerbaId: "terere-paraguayo",
      preset: { temperature: null, shape: null, servingMl: 60 },
    });
    expect(game().session).toMatchObject({ preparation: "terere", phase: "cebar", liquid: 0.6 });
  });

  it("la mesa arranca con lo que recomendó el amigo", () => {
    game().goTo({
      station: "mesa", mateId: "argentino", yerbaId: "baldo",
      preset: { temperature: 70, shape: "plana", servingMl: 35 },
    });
    expect(game()).toMatchObject({ servingMl: 35, session: { temperature: 70, shape: null } });
    game().dispatch({ type: "encenderPava" });
    pass(20);
    game().dispatch({ type: "pasarAlTermo", seconds: 9 });
    game().dispatch({ type: "echarYerba", seconds: 9 });
    game().dispatch({ type: "terminarYerba" });
    expect(game().session).toMatchObject({ phase: "forma", shape: "plana" });
  });

  it("sin invitación, la mesa siguiente vuelve a lo de siempre", () => {
    game().goTo({ station: "mesa", mateId: "argentino", yerbaId: "baldo", preset: { temperature: 70, shape: "plana", servingMl: 35 } });
    game().goTo({ station: "yerbas", mateId: "argentino", countryId: "uruguay" });
    game().goTo({ station: "mesa", mateId: "argentino", yerbaId: "canarias" });
    expect(game()).toMatchObject({ servingMl: 40, preset: null, session: { temperature: null } });
  });
});

describe("estante", () => {
  const visit = (mateId: "argentino" | "camionero", countryId: "argentina" | "uruguay") =>
    game().goTo({ station: "yerbas", mateId, countryId });

  it("cada mate abre las yerbas de su país", () => {
    game().goTo({ station: "mate", mateId: "camionero" });
    visit("camionero", "uruguay");
    expect(game().countryId).toBe("uruguay");
  });

  it("al volver de una yerba sigue en el país donde estaba", () => {
    game().goTo({ station: "mate", mateId: "camionero" });
    visit("camionero", "uruguay");
    game().goTo({ countryId: "argentina" });
    game().goTo({ station: "yerba", mateId: "camionero", yerbaId: "taragui", countryId: "argentina" });
    visit("camionero", "uruguay");
    expect(game().countryId).toBe("argentina");
    game().goTo({ station: "mate", mateId: "argentino" });
    visit("argentino", "argentina");
    game().goTo({ station: "mate", mateId: "camionero" });
    visit("camionero", "uruguay");
    expect(game().countryId).toBe("uruguay");
  });
});

describe("sesión", () => {
  it("volver a la mesa con otra yerba empieza de cero", () => {
    game().press("cebar");
    pass(2);
    game().goTo({ yerbaId: "baldo", mateId: "camionero", station: "mesa" });
    expect(game().session).toMatchObject({ phase: "calentar", liquid: 0 });
    expect(game().held).toBeNull();
  });
});

describe("sonidos", () => {
  it("solo suena lo que está pasando", () => {
    expect(soundsFor(game())).toEqual({});
    game().press("cebar");
    pass(REACH_SECONDS + 0.2);
    expect(Object.keys(soundsFor(game()))).toEqual(["jugo"]);
  });

  it("toma en tres chupadas cortas, con un respiro entre una y otra", () => {
    game().dispatch({ type: "cebar", amount: 0.9 });
    const heard: string[] = [];
    const stop = useGame.subscribe((now, before) => heard.push(...cuesFor(before, now).map((cue) => cue.name)));
    game().press("tomar");
    game().release();
    pass(REACH_SECONDS + SIP_SECONDS + 0.05);
    const afterOne = game().session.liquid;
    expect(afterOne).toBeCloseTo(0.6, 2);
    expect(game().flow).toBe(0);
    pass(SIP_PERIOD - SIP_SECONDS - 0.1);
    expect(game().session.liquid).toBe(afterOne);
    pass(SIP_PERIOD * (SIPS - 1) + 0.2);
    stop();
    expect(game()).toMatchObject({ held: null, session: { liquid: 0, matesDrunk: 1 } });
    expect(heard.filter((name) => name !== "bombilla")).toEqual(["sorbo", "sorbo", "ruidito"]);
  });
});
