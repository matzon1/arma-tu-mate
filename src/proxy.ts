import { NextResponse, type NextRequest } from "next/server";
import { isLang, LANG_COOKIE, preferredLang } from "@/i18n/lang";

/** Todas las pantallas viven bajo su idioma. A quien llega sin él se lo elige y se lo lleva ahí. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isLang(pathname.split("/")[1])) return NextResponse.next();
  const lang = preferredLang(request.cookies.get(LANG_COOKIE)?.value, request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.redirect(url);
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

/** Lo que termina en ".algo" es un archivo (modelos, sonidos, fotos) y no tiene idioma. */
export const config = { matcher: ["/((?!_next/|.*\\.\\w+$).*)"] };
