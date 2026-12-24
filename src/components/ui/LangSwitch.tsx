"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LANG_COOKIE, LOCALE, otherLang, type Lang } from "@/i18n";
import { useLang } from "@/i18n/client";
import { buttonStyles } from "./buttonStyles";

/** Cada idioma, con el nombre que le dan quienes lo hablan. */
const NAMES: Record<Lang, string> = { es: "Español", en: "English" };
const YEAR = 60 * 60 * 24 * 365;

/** Se recuerda para la próxima vez que alguien entre sin idioma en la dirección. */
function remember(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${YEAR}; samesite=lax`;
}

/** La misma pantalla en el otro idioma. */
export function LangSwitch() {
  const router = useRouter();
  const other = otherLang(useLang());
  const path = `/${[other, ...usePathname().split("/").slice(2)].join("/")}`;
  return (
    <Link
      href={path}
      lang={LOCALE[other]}
      hrefLang={LOCALE[other]}
      className={buttonStyles("quiet")}
      onClick={(event) => {
        remember(other);
        // Con Ctrl se abre en otra pestaña, como cualquier enlace.
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        router.replace(path + window.location.search);
      }}
    >
      {NAMES[other]}
    </Link>
  );
}
