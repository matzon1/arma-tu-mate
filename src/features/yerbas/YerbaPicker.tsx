"use client";

import Link from "next/link";
import { ChoiceGroup } from "@/components/ui";
import { CEBADO_COUNTRIES, resolveMateId, yerbasOf, type CountryId, type MateId } from "@/domain/catalog";
import { useGame } from "@/game/store";
import { usePointed } from "@/game/usePointed";
import { useRoutes, useTexts } from "@/i18n/client";

export function YerbaPicker({ mateId }: { mateId: MateId }) {
  const countryId = useGame((s) => s.countryId);
  const goTo = useGame((s) => s.goTo);
  const pointedBy = usePointed();
  const routes = useRoutes();
  const { yerba: t, countries } = useTexts();
  const choices = CEBADO_COUNTRIES.map((id) => ({ value: id as CountryId, label: countries[id] }));
  return (
    <section className="rounded-2xl bg-noche/65 p-3 sm:p-4" aria-label={t.byCountry}>
      <ChoiceGroup
        legend={t.country}
        choices={choices}
        value={countryId}
        onChange={(country) => goTo({ countryId: country })}
      >
        {/* Paraguay no tiene yerba para elegir: va derecho a cebar el tereré. */}
        <Link
          href={routes.matear("terere", "terere-paraguayo")}
          {...pointedBy("terere-paraguayo")}
          className="flex min-h-12 flex-1 flex-col items-center justify-center rounded-xl px-2 py-1.5 text-center ring-1 ring-crema/45 transition-colors ring-inset hover:bg-crema hover:text-noche data-pointed:bg-crema data-pointed:text-noche"
        >
          <span className="text-lg leading-tight font-bold">{countries.paraguay}</span>
          <span className="text-sm leading-tight">{t.pourTerere}</span>
        </Link>
      </ChoiceGroup>
      <ul className="mt-3 flex flex-wrap justify-center gap-2">
        {yerbasOf(countryId).map((yerba) => (
          <li key={yerba.id}>
            <Link
              href={routes.yerba(resolveMateId(mateId, yerba), yerba.id)}
              {...pointedBy(yerba.id)}
              className="pointer-events-auto flex min-h-11 items-center rounded-xl px-3.5 text-lg ring-1 ring-crema/35 hover:bg-crema hover:text-noche"
            >
              {yerba.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
