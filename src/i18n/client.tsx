"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { routesFor } from "@/lib/routes";
import { TEXTS, type Lang } from ".";

const LangContext = createContext<Lang>("es");

export const LangProvider = ({ lang, children }: { lang: Lang; children: ReactNode }) => (
  <LangContext value={lang}>{children}</LangContext>
);

export const useLang = () => useContext(LangContext);
export const useTexts = () => TEXTS[useLang()];
/** Las direcciones del sitio, en el idioma de la pantalla. */
export function useRoutes() {
  const lang = useLang();
  return useMemo(() => routesFor(lang), [lang]);
}
