import type { Metadata } from "next";
import { lang as langParam } from "next/root-params";
import { routesFor } from "@/lib/routes";
import { isLang, LANGS, LOCALE, TEXTS } from ".";

/** El idioma sale de la dirección. Una dirección perdida se contesta en español. */
export async function getLang() {
  const param = await langParam();
  return isLang(param) ? param : "es";
}

/** Textos y direcciones para los componentes del servidor. */
export async function getI18n() {
  const lang = await getLang();
  return { lang, t: TEXTS[lang], routes: routesFor(lang) };
}

type PathIn = (routes: ReturnType<typeof routesFor>) => string;

/** Le cuenta al buscador dónde está la misma página en cada idioma. */
export function translated(canonical: string, pathIn: PathIn): Metadata["alternates"] {
  return {
    canonical,
    languages: Object.fromEntries(LANGS.map((lang) => [LOCALE[lang], pathIn(routesFor(lang))])),
  };
}
