import type { CebadoCountryId, CountryId, MateId, YerbaId } from "@/domain/catalog";

export interface MateTexts {
  name: string;
  /** En medio de una oración: "Baldo en mate argentino tradicional". */
  inline: string;
  /** Para nombrarlo donde hay poco lugar. */
  short: string;
  description: string;
  /** Su bombilla, que se puede mirar aparte. */
  bombilla: string;
}

/** Lo que cuenta la ficha de una yerba. Las fuentes están en el README. */
export interface YerbaTexts {
  history: string;
  taste: string;
  type: string;
  /** Por qué le va esa agua. */
  water: string;
}

export const countries: Record<CountryId, string> = {
  argentina: "Argentina",
  uruguay: "Uruguay",
  paraguay: "Paraguay",
};

export const mates: Record<MateId, MateTexts> = {
  argentino: {
    name: "Mate argentino tradicional",
    inline: "mate argentino tradicional",
    short: "Argentino",
    description: "De metal, con cintura y boca abierta.",
    bombilla: "De alpaca, con anillos de bronce y filtro de coco.",
  },
  camionero: {
    name: "Mate uruguayo camionero",
    inline: "mate uruguayo camionero",
    short: "Camionero",
    description: "Forrado en cuero, de boca bien ancha.",
    bombilla: "Camionera, de acero y con filtro de cuchara.",
  },
  terere: {
    name: "Tereré paraguayo",
    inline: "tereré paraguayo",
    short: "Tereré",
    description: "En vaso de vidrio, con hielo, menta y naranja.",
    bombilla: "De acero, ancha y recta, con filtro de paleta.",
  },
};

/** Cómo es la yerba de cada país. */
export const yerbaKinds: Record<CebadoCountryId, { name: string; look: string }> = {
  argentina: { name: "Yerba argentina", look: "Hoja gruesa, con palo" },
  uruguay: { name: "Yerba uruguaya", look: "Molida bien fina, casi sin palo" },
};

const MILD = "Las yerbas suaves piden el agua menos caliente.";
const INYM = "Es el rango que recomienda el Instituto Nacional de la Yerba Mate.";
const FINE = "La molienda fina pide agua menos caliente que la gruesa.";

export const yerbas: Record<YerbaId, YerbaTexts> = {
  playadito: {
    history:
      "La hace la cooperativa de Colonia Liebig, en Corrientes, fundada en 1926 por familias de inmigrantes. Toma el nombre de un paraje de la zona y hoy es de las más vendidas del país.",
    taste: "Suave y equilibrado.",
    type: "Con palo y poco polvo.",
    water: MILD,
  },
  taragui: {
    history:
      "Es la marca madre de Las Marías, en Corrientes. La familia Navajas plantó sus yerbales en 1924 y empezó a envasar en origen años después. Taragüi es “Corrientes” en guaraní.",
    taste: "Intenso y tradicional.",
    type: "Con palo, molienda clásica argentina.",
    water: "Las yerbas intensas aguantan mejor el agua más caliente.",
  },
  andresito: {
    history:
      "Nació en Andresito, Misiones, de una cooperativa de productores. Durante años le vendieron su yerba a otras marcas, hasta que en 1996 sacaron la propia.",
    taste: "Equilibrado, de intensidad media.",
    type: "Con palo, tradicional.",
    water: INYM,
  },
  cbse: {
    history:
      "La creó la familia Orquera en 1978, en San Francisco, Córdoba, mezclando yerba y hierbas en su casa. Fue la primera yerba compuesta del país, y Hierbas Serranas, su primer producto.",
    taste: "Fresco y herbal: peperina, menta y poleo.",
    type: "Compuesta: yerba con palo y hierbas.",
    water: "Con menos calor no se pierde el sabor de las hierbas.",
  },
  "la-merced": {
    history:
      "Es la línea premium de Las Marías. Separa sus variedades por zona de origen o por forma de elaboración: esta, de Campo, viene de yerbales correntinos.",
    taste: "Suave, con carácter propio.",
    type: "Con palo, de zona seleccionada.",
    water: INYM,
  },
  union: {
    history:
      "La hace Las Marías, en Corrientes, la misma casa de Taragüi. Salió en 1982 como la primera yerba pensada para ser suave, y su lema es “que haya unión”.",
    taste: "Suave, menos amarga que Taragüi.",
    type: "Con palo.",
    water: MILD,
  },
  mananita: {
    history:
      "También de Las Marías, en Corrientes. Se arma con lotes suaves para que sea fácil de tomar desde el primer mate, y por eso la recomiendan para empezar.",
    taste: "Liviano desde la primera cebada.",
    type: "Con palo y bajo contenido de polvo.",
    water: MILD,
  },
  baldo: {
    history:
      "La fundaron en 1920 los hermanos Baldo, hijos de italianos, en el sur de Brasil. Sigue en la familia y se hizo famosa del otro lado de la frontera, en Uruguay.",
    taste: "Intenso y duradero, con mucha espuma.",
    type: "Molienda fina: 90 % hoja y 10 % palo.",
    water: FINE,
  },
  canarias: {
    history:
      "Los hermanos González abrieron su almacén en Pando en 1951, y una década después importaban yerba de Brasil. El nombre es por su padre, que llegó de las islas Canarias. Es la más tomada de Uruguay.",
    taste: "Más intenso que el de las argentinas.",
    type: "Molienda fina, casi sin palo.",
    water: FINE,
  },
  "terere-paraguayo": {
    history:
      "Es la bebida de Paraguay, de origen guaraní. Se toma en ronda, y desde 2020 es Patrimonio Cultural Inmaterial de la Humanidad. Cuando lleva jugo en vez de agua, le dicen tereré ruso.",
    taste: "Fresco: el amargo de la yerba con naranja y menta.",
    type: "Yerba con palo, en vaso y con hielo.",
    water: "Se ceba con jugo helado, nunca con agua caliente.",
  },
};
