"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { MATES, neighborMate, type MateId } from "@/domain/catalog";
import { useRoutes, useTexts } from "@/i18n/client";

/** Pasar de un mate a otro sin volver a la mesa: con las flechas de la pantalla o del teclado. */
export function MateArrows({ mateId }: { mateId: MateId }) {
  const router = useRouter();
  const routes = useRoutes();
  const t = useTexts().mate;
  useEffect(() => {
    const turn = (event: KeyboardEvent) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      // En las opciones y en los controles, las flechas ya tienen su uso.
      if (!step || event.target instanceof HTMLInputElement) return;
      router.replace(routes.mate(neighborMate(mateId, step as 1 | -1).id));
    };
    window.addEventListener("keydown", turn);
    return () => window.removeEventListener("keydown", turn);
  }, [router, routes, mateId]);

  // Van a los costados de lo que dejan libre los controles.
  return (
    <nav aria-label={t.all(MATES.length)}>
      <Arrow to={neighborMate(mateId, -1).id} direction={-1} place="left-3 sm:left-8 short:left-3" />
      <Arrow to={neighborMate(mateId, 1).id} direction={1} place="right-3 sm:right-8 short:right-[calc(min(28.25rem,50vw)+0.75rem)]" />
    </nav>
  );
}

function Arrow({ to, direction, place }: { to: MateId; direction: 1 | -1; place: string }) {
  const routes = useRoutes();
  const { mates, mate } = useTexts();
  const { name, short } = mates[to];
  return (
    <Link
      href={routes.mate(to)}
      replace
      aria-label={mate.other(name)}
      className={`pointer-events-auto absolute top-[30%] flex w-16 -translate-y-1/2 flex-col items-center gap-1 rounded-2xl py-2 text-center landscape:top-[40%] sm:w-20 short:top-[44%] ${place}`}
    >
      <span className="grid size-12 place-items-center rounded-full bg-noche/70 sm:size-14">
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className={`size-7 fill-none stroke-current stroke-[2.5] ${direction === 1 ? "" : "-scale-x-100"}`}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 5 7 7-7 7" />
        </svg>
      </span>
      <span className="rounded-md bg-noche/70 px-1.5 text-xs leading-5 font-medium sm:text-sm">{short}</span>
    </Link>
  );
}
