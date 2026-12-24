"use client";

import { useLang, useTexts } from "@/i18n/client";

const AUTHOR = "Matias Sauan";
const link =
  "flex min-h-11 items-center px-1 underline decoration-crema/45 underline-offset-4 transition-colors hover:decoration-crema";

/** La firma. Se abre aparte para no perder el mate a medio hacer. */
export function Credit() {
  const lang = useLang();
  const { site } = useTexts();
  const links = [
    { name: "Portfolio", href: `https://matiassauan.com/?lang=${lang}` },
    { name: "GitHub", href: "https://github.com/matzon1" },
  ];
  return (
    <footer className="pointer-events-auto mx-auto mt-2 flex w-fit items-center gap-x-2.5 rounded-xl bg-noche/60 px-3 text-sm whitespace-nowrap sm:gap-x-3 sm:px-4 sm:text-base short:mt-1.5">
      <p>
        {site.madeBy} <strong>{AUTHOR}</strong>
      </p>
      {links.map(({ name, href }) => (
        <a key={name} href={href} target="_blank" rel="noopener" className={link}>
          {name}
          <span className="sr-only">&nbsp;{site.newTab}</span>
        </a>
      ))}
    </footer>
  );
}
