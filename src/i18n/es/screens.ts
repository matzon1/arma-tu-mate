import type { Preparation } from "@/domain/catalog";
import type { Failure, Phase, Temperature, YerbaShape } from "@/domain/session";

/** Parte destacada y lo que sigue. */
export type Lead = readonly [strong: string, rest: string];

/** Todo lo que se lee en pantalla. */
export const site = {
  name: "Armá tu mate",
  description:
    "Elegí el mate y la yerba, calentá el agua, hacé la montañita y cebate unos mates en la cocina de casa.",
  loading: "Abriendo la cocina",
  no3d: "No se pudo abrir la cocina en 3D. Activá la aceleración por hardware del navegador y recargá la página.",
  close: "Cerrar",
  newTab: "(se abre en otra pestaña)",
  madeBy: "Hecho por",
};

export const audio = {
  sound: "Sonido",
  soundOff: "Silenciar todo",
  soundOn: "Activar sonido",
  music: "Música",
  musicOff: "Apagar la música",
  musicOn: "Poner música",
};

export const notFound = {
  title: "Ese mate no existe",
  subtitle: "La dirección no corresponde a ningún mate ni yerba.",
  action: "Elegir un mate",
};

export const home = {
  subtitle: "Tocá uno para verlo de cerca.",
  list: "Mates",
};

export const mate = {
  back: "Ver los tres mates",
  all: (count: number) => `Los ${count} mates`,
  other: (name: string) => `Ver el otro: ${name}`,
  turnWhat: "Qué querés girar",
  mate: "Mate",
  glass: "Vaso",
  bombilla: "Bombilla",
  dragMate: "Arrastralo para girarlo.",
  dragBombilla: "Arrastrala para girarla.",
  turnLeft: "Girar a la izquierda",
  turnRight: "Girar a la derecha",
  whichYerba: "¿Con qué yerba lo querés?",
  toJug: "Pasar a la jarra y cebar",
};

export const yerba = {
  title: "Elegí la yerba",
  back: "Cambiar el mate",
  byCountry: "Yerbas por país",
  country: "País",
  pourTerere: "Cebar tereré",
  others: "Ver las otras yerbas",
  card: (name: string) => `Ficha de ${name}`,
  details: "Historia, gusto, tipo y temperatura",
  taste: "Gusto",
  type: "Tipo",
  water: "Agua",
  range: (from: number, to: number) => `${from} a ${to} °C`,
  cold: "Bien frío",
  prepare: (name: string) => `Preparar con ${name}`,
};

interface Vessel {
  label: string;
  fact: string;
  amount: string;
  over: string;
  tooMuch: Lead;
  hold: Lead;
  caution: Lead;
  empty: string;
  refill: string;
}

const vessels: Record<Preparation, Vessel> = {
  cebado: {
    label: "En el mate",
    fact: "En el termo",
    amount: "Cuánta agua",
    over: "¡Estás volcando en la mesa! Volvé el termo arriba del mate.",
    tooMuch: ["es demasiado", "para este mate: elegí menos."],
    hold: ["O agarrá el termo y bajalo:", "cuanto más abajo, más agua. Soltá para cortar."],
    caution: [
      "No lo llenes de más:",
      "pasada la marca se lava la yerba, y si rebalsa o corrés el termo se te vuelca todo en la mesa.",
    ],
    empty: "Se terminó el agua del termo.",
    refill: "Calentar más agua",
  },
  terere: {
    label: "En el vaso",
    fact: "En la jarra",
    amount: "Cuánto jugo",
    over: "¡Estás volcando en la mesa! Volvé la jarra arriba del vaso.",
    tooMuch: ["es demasiado", "para este vaso: elegí menos."],
    hold: ["O agarrá la jarra y bajala:", "cuanto más abajo, más jugo. Soltá para cortar."],
    caution: [
      "No lo llenes de más:",
      "pasada la marca se lava la yerba, y si rebalsa o corrés la jarra se te vuelca todo en la mesa.",
    ],
    empty: "Se terminó el jugo.",
    refill: "Llenar la jarra",
  },
};

const titles: Record<Phase, string> = {
  calentar: "¿A cuánto calentás el agua?",
  termo: "Pasá el agua al termo",
  yerba: "Echá la yerba en el mate",
  forma: "¿Con montañita o sin?",
  cebar: "Cebá y tomá",
};

const heat: Record<Temperature, string> = {
  70: "Suave, rinde más",
  80: "Con más cuerpo",
  90: "Fuerte, se lava antes",
};

const shapes: Record<YerbaShape, { label: string; hint: string }> = {
  montanita: { label: "Con montañita", hint: "Queda yerba seca y rinde más" },
  plana: { label: "Sin montañita", hint: "Más fuerte al principio" },
};

const failures: Record<Failure, Record<Preparation, string>> = {
  lavado: {
    cebado: "Te pasaste de agua: el mate rebalsó y la yerba quedó lavada.",
    terere: "Te pasaste de jugo: el vaso rebalsó y la yerba quedó lavada.",
  },
  derrame: {
    cebado: "Derramaste el agua por toda la mesa. El chorro va adentro del mate.",
    terere: "Derramaste el jugo por toda la mesa. El chorro va adentro del vaso.",
  },
};

export const table = {
  yerbaInMate: (yerba: string, mate: string) => `${yerba} en ${mate}`,
  backToGlass: "Ver el vaso y la bombilla",
  changeYerba: "Cambiar la yerba",
  titles,
  failed: "¡Fallaste!",
  failures,
  retry: "Volver a intentar",
  heating: "Calentando el agua",
  overflowing: "¡Pará, que rebalsa!",
  closing: "Cerrando el termo",
  shaping: "Armando la montañita",
  placingStraw: "Clavando la bombilla",
  stop: "Parar",

  temperature: "Temperatura del agua",
  heat,
  likeFriend: "Como lo toma tu amigo",
  idealFor: (yerba: string) => `Ideal para ${yerba}`,
  until: (degrees: number) => `Hasta ${degrees} °C`,
  turnOnKettle: "Encender la pava",
  thermos: "Termo",
  screwing: "Enroscando el tapón",
  fillThermos: "Llenar el termo",
  waterReady: (degrees: number | null) => `El agua te espera en el termo, a ${degrees} °C.`,
  yerba: "Yerba",
  addYerba: "Echar yerba",
  done: "Listo",
  shape: "Forma de la yerba",
  shapes,
  startPouring: "Empezar a cebar",

  pour: "Cebar",
  drink: "Tomar",
  vessels,
  amountOf: (ml: number, total: number) => `${ml} de ${total} ml`,
  amountOfSpoken: (ml: number, total: number) => `${ml} de ${total} mililitros`,
  tooFull: (ml: number) => `${ml} mililitros: te pasaste`,
  spoken: (ml: number) => `${ml} mililitros`,
  spilled: "Derramado",
  drunk: "Tomados",
  washed: "La yerba ya está lavada.",
  newYerba: "Poner yerba nueva",
  fillToHere: "Llená hasta acá",
  overflows: "Rebalsa",

  advice: {
    past: "Te pasaste: se está lavando la yerba. Tomá antes de que rebalse.",
    almost: "Ya está casi lleno: soltá.",
    ideal: ["Cebado ideal: mirá la espumita.", "Tocá Tomar."] as Lead,
    tapPour: (ml: number): Lead => ["Tocá Cebar", `y se sirven ${ml} ml.`],
    served: "Ya está servido: tocá Tomar.",
    betterAt: (degrees: number) => `Con el agua a ${degrees} °C hace más espumita.`,
    anotherIsTooMuch: (ml: number) => `Con otros ${ml} ml te pasás.`,
  },

  hints: {
    turnOnKettle: "Tocá la pava para encenderla",
    fillThermos: "Tocá la pava para llenar el termo",
    pack: "Tocá el paquete",
    jug: "Agarrá la jarra",
    thermos: "Agarrá el termo",
  },
};
