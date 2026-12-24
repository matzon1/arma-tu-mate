export const LANGS = ["es", "en"] as const;
export type Lang = (typeof LANGS)[number];

export const isLang = (value: unknown): value is Lang => LANGS.some((lang) => lang === value);

/** Para `<html lang>` y los buscadores. */
export const LOCALE: Record<Lang, string> = { es: "es-AR", en: "en" };

/** Donde se guarda el idioma que eligió la persona. */
export const LANG_COOKIE = "idioma";

export const otherLang = (lang: Lang): Lang => (lang === "es" ? "en" : "es");

/**
 * El idioma de quien llega a una dirección sin idioma: el que eligió antes o el de su navegador.
 * Quien no lee español ve inglés; un buscador, que no dice nada o dice "cualquiera", ve español.
 */
export function preferredLang(saved: string | undefined, acceptLanguage: string | null): Lang {
  if (isLang(saved)) return saved;
  if (!acceptLanguage || /^\s*\*?\s*$/.test(acceptLanguage)) return "es";
  const wanted = acceptLanguage
    .split(",")
    .map((entry) => {
      const [tag, ...options] = entry.trim().toLowerCase().split(";");
      const weight = options.map((option) => /^\s*q=([\d.]+)$/.exec(option)?.[1]).find(Boolean);
      return { lang: tag.split("-")[0], weight: weight === undefined ? 1 : Number(weight) };
    })
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight);
  return wanted.map(({ lang }) => lang).find(isLang) ?? "en";
}
