"use client";

import Link from "next/link";
import { MATES } from "@/domain/catalog";
import { usePointed } from "@/game/usePointed";
import { useRoutes, useTexts } from "@/i18n/client";

/** Los mismos tres mates de la mesa, como enlaces y en el mismo orden. */
export function MateList() {
  const pointedBy = usePointed();
  const routes = useRoutes();
  const { home, mates } = useTexts();
  return (
    <nav aria-label={home.list}>
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {MATES.map(({ id }) => (
          <li key={id}>
            <Link
              href={routes.mate(id)}
              {...pointedBy(id)}
              className="pointer-events-auto block h-full rounded-xl bg-noche/60 px-2 py-3 text-center transition-colors hover:bg-noche/85 sm:px-4"
            >
              <span className="block leading-tight font-bold sm:text-lg">{mates[id].name}</span>
              <span className="mt-1 hidden text-base leading-snug sm:block">{mates[id].description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
