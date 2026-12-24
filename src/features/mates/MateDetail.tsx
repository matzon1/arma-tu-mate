"use client";

import Link from "next/link";
import { ChoiceGroup } from "@/components/ui";
import { CEBADO_COUNTRIES, yerbasOf, type Mate } from "@/domain/catalog";
import { useGame } from "@/game/store";
import type { Subject } from "@/game/types";
import { turntables } from "@/game/turntable";
import { useRoutes, useTexts } from "@/i18n/client";
import { TerereIntro } from "./TerereIntro";

/** Un mate de cerca: se lo gira, a él o a su bombilla, y se elige con qué yerba va. */
export function MateDetail({ mate }: { mate: Mate }) {
  const subject = useGame((s) => s.subject);
  const look = useGame((s) => s.look);
  const { mate: t, mates } = useTexts();
  const { name, description, bombilla } = mates[mate.id];
  const isTerere = mate.id === "terere";
  const subjects: { value: Subject; label: string }[] = [
    { value: "mate", label: isTerere ? t.glass : t.mate },
    { value: "bombilla", label: t.bombilla },
  ];
  return (
    <section
      data-girar
      aria-label={name}
      className="w-full rounded-2xl bg-noche/80 p-3 landscape:grid landscape:grid-cols-[minmax(17rem,2fr)_5fr] landscape:items-center landscape:gap-6 landscape:p-4 short:block short:p-3"
    >
      <div>
        <div className="flex items-center gap-2">
          <TurnButton direction={-1} />
          <ChoiceGroup legend={t.turnWhat} choices={subjects} value={subject} onChange={look} />
          <TurnButton direction={1} />
        </div>
        <p className="mt-2 text-center text-base leading-snug text-balance">
          {subject === "mate" ? description : bombilla}{" "}
          <span className="short:hidden">
            {subject === "mate" ? t.dragMate : t.dragBombilla}
          </span>
        </p>
      </div>
      {isTerere ? <TerereIntro /> : <YerbaKinds mate={mate} />}
    </section>
  );
}

/** Las dos yerbas se ven de verdad: son las mismas fotos que lleva la del mate. */
function YerbaKinds({ mate }: { mate: Mate }) {
  const routes = useRoutes();
  const { mate: t, yerbaKinds } = useTexts();
  return (
    <div>
      <h2 className="mt-3 mb-2 text-lg leading-tight landscape:mt-0 short:mt-2 short:text-base">
        {t.whichYerba}
      </h2>
      <ul className="grid grid-cols-2 gap-2 landscape:gap-3 short:gap-2">
        {CEBADO_COUNTRIES.map((countryId) => {
          const { name, look } = yerbaKinds[countryId];
          const yerbas = yerbasOf(countryId);
          return (
            <li key={countryId}>
              <Link
                href={routes.yerbas(mate.id, countryId)}
                className="pointer-events-auto flex h-full flex-col overflow-hidden rounded-xl bg-crema text-noche transition-colors hover:bg-white landscape:flex-row short:flex-col"
              >
                <span
                  aria-hidden
                  className="block h-14 shrink-0 bg-cover bg-center landscape:h-auto landscape:w-28 short:h-9 short:w-auto"
                  style={{ backgroundImage: `url(/textures/yerba-${yerbas[0].cut}-color.webp)` }}
                />
                <span className="block px-3 pt-2 pb-2.5">
                  <span className="block leading-tight font-bold">{name}</span>
                  <span className="mt-0.5 block text-sm leading-snug">{look}</span>
                  <span className="mt-1 block text-sm leading-snug text-noche/80 short:hidden">
                    {yerbas.map((yerba) => yerba.name).join(", ")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TurnButton({ direction }: { direction: 1 | -1 }) {
  const t = useTexts().mate;
  return (
    <button
      type="button"
      aria-label={direction === 1 ? t.turnRight : t.turnLeft}
      onClick={() => turntables[useGame.getState().subject].push(direction)}
      className="pointer-events-auto grid size-12 shrink-0 place-items-center rounded-xl bg-crema/15 transition-colors hover:bg-crema/25"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className={`size-6 fill-none stroke-current stroke-2 ${direction === 1 ? "-scale-x-100" : ""}`}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 5v5h5" />
        <path d="M4.6 10A8 8 0 1 1 4 14" />
      </svg>
    </button>
  );
}
