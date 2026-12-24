import type { CountryId, Yerba } from "./types";

export const YERBAS: readonly Yerba[] = [
  {
    id: "playadito",
    countryId: "argentina",
    name: "Playadito",
    preparation: "cebado",
    cut: "gruesa",
  },
  {
    id: "taragui",
    countryId: "argentina",
    name: "Taragüi",
    preparation: "cebado",
    cut: "gruesa",
  },
  {
    id: "andresito",
    countryId: "argentina",
    name: "Andresito",
    preparation: "cebado",
    cut: "gruesa",
  },
  {
    id: "cbse",
    countryId: "argentina",
    name: "CBSé",
    preparation: "cebado",
    cut: "gruesa",
  },
  {
    id: "la-merced",
    countryId: "argentina",
    name: "La Merced",
    preparation: "cebado",
    cut: "gruesa",
  },
  {
    id: "union",
    countryId: "argentina",
    name: "Unión",
    preparation: "cebado",
    cut: "gruesa",
  },
  {
    id: "mananita",
    countryId: "argentina",
    name: "Mañanita",
    preparation: "cebado",
    cut: "gruesa",
  },
  {
    id: "baldo",
    countryId: "uruguay",
    name: "Baldo",
    preparation: "cebado",
    cut: "fina",
  },
  {
    id: "canarias",
    countryId: "uruguay",
    name: "Canarias",
    preparation: "cebado",
    cut: "fina",
  },
  {
    id: "terere-paraguayo",
    countryId: "paraguay",
    name: "Tereré",
    preparation: "terere",
    cut: "gruesa",
  },
];

export function findYerba(id: string): Yerba | undefined {
  return YERBAS.find((yerba) => yerba.id === id);
}

/** Los países con yerba para cebar: el tereré va aparte. */
export const CEBADO_COUNTRIES = ["argentina", "uruguay"] as const satisfies readonly CountryId[];
export type CebadoCountryId = (typeof CEBADO_COUNTRIES)[number];

export function yerbasOf(countryId: CountryId): readonly Yerba[] {
  return YERBAS.filter((yerba) => yerba.countryId === countryId);
}
