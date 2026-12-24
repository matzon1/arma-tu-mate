export type CountryId = "argentina" | "uruguay" | "paraguay";

export type MateId = "argentino" | "camionero" | "terere";

export type YerbaId =
  | "playadito"
  | "taragui"
  | "andresito"
  | "cbse"
  | "la-merced"
  | "union"
  | "mananita"
  | "baldo"
  | "canarias"
  | "terere-paraguayo";

export interface Mate {
  id: MateId;
  countryId: CountryId;
}

/**
 * Cómo se prepara una yerba:
 * - `cebado`: pava eléctrica, yerba, montañita y agua caliente.
 * - `terere`: el vaso ya viene armado y se ceba con la jarra fría.
 */
export type Preparation = "cebado" | "terere";

/** Molienda: `fina` es casi polvo, con poco palo (uruguaya); `gruesa` lleva hoja y palo. */
export type YerbaCut = "fina" | "gruesa";

export interface Yerba {
  id: YerbaId;
  countryId: CountryId;
  /** La marca, que se escribe igual en todos los idiomas. */
  name: string;
  preparation: Preparation;
  cut: YerbaCut;
}
