"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LANG_COOKIE, LANGS, LOCALE, otherLang, type Lang } from "@/i18n";
import { useLang } from "@/i18n/client";

/** Cada idioma, con el nombre que le dan quienes lo hablan. */
const NAMES: Record<Lang, string> = { es: "Español", en: "English" };
/** En el orden en que se leen: EN/ES. */
const CODES = [...LANGS].sort();
const LABEL = CODES.join("/").toUpperCase();
const YEAR = 60 * 60 * 24 * 365;

/** Se recuerda para la próxima vez que alguien entre sin idioma en la dirección. */
function remember(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${YEAR}; samesite=lax`;
}

/** La misma pantalla en el otro idioma. */
export function LangSwitch() {
  const router = useRouter();
  const lang = useLang();
  const other = otherLang(lang);
  const path = `/${[other, ...usePathname().split("/").slice(2)].join("/")}`;
  return (
    <Link
      href={path}
      hrefLang={LOCALE[other]}
      title={NAMES[other]}
      aria-label={`${LABEL}, ${NAMES[other]}`}
      className="relative rounded-lg bg-noche/45 px-2.5 py-1.5 text-sm leading-none text-crema before:absolute before:-inset-2 hover:bg-noche/70"
      onClick={(event) => {
        remember(other);
        // Con Ctrl se abre en otra pestaña, como cualquier enlace.
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        router.replace(path + window.location.search);
      }}
    >
      {CODES.map((code, i) => (
        <span key={code}>
          {i > 0 && <span className="opacity-60">/</span>}
          <span className={code === lang ? "font-bold" : "opacity-75"}>{code.toUpperCase()}</span>
        </span>
      ))}
    </Link>
  );
}
