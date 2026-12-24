"use client";

import { useLang, useTexts } from "@/i18n/client";

const AUTHOR = "Matias Sauan";
const link =
  "relative underline decoration-crema/45 underline-offset-2 transition-colors before:absolute before:-inset-x-1 before:-inset-y-2 hover:decoration-crema";

/** La firma, chiquita. Se abre aparte para no perder el mate a medio hacer. */
export function Credit() {
  const lang = useLang();
  const { site } = useTexts();
  const links = [
    { name: "Portfolio", href: `https://matiassauan.com/?lang=${lang}` },
    { name: "GitHub", href: "https://github.com/matzon1" },
  ];
  return (
    <footer className="pointer-events-auto flex w-fit gap-x-2 rounded-md bg-noche/45 px-2 py-1 text-xs leading-none whitespace-nowrap">
      <p>
        {site.madeBy} {AUTHOR}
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
