import type { CountryId, MateId, YerbaId } from "@/domain/catalog";
import { presetFields, type Preset, type Recipe } from "@/domain/recipe";
import type { Lang } from "@/i18n/lang";

export const SHELF_PARAM = "pais";

const query = (fields: Record<string, string>) => `?${new URLSearchParams(fields)}`;

/** Todas las direcciones empiezan con el idioma. */
export const routesFor = (lang: Lang) => ({
  home: () => `/${lang}`,
  mate: (mateId: MateId) => `/${lang}/mates/${mateId}`,
  /** Sin país, el estante abre en el del mate. */
  yerbas: (mateId: MateId, countryId?: CountryId) =>
    `/${lang}/yerbas/${mateId}${countryId ? query({ [SHELF_PARAM]: countryId }) : ""}`,
  yerba: (mateId: MateId, yerbaId: YerbaId) => `/${lang}/yerbas/${mateId}/${yerbaId}`,
  matear: (mateId: MateId, yerbaId: YerbaId, preset?: Preset) =>
    `/${lang}/matear/${mateId}/${yerbaId}${preset ? query(presetFields(preset)) : ""}`,
  /** La invitación viaja entera en el enlace: no se guarda nada y no vence. */
  invitacion: ({ mateId, yerbaId, ...preset }: Recipe) =>
    `/${lang}/invitacion/${mateId}/${yerbaId}${query(presetFields(preset))}`,
});
