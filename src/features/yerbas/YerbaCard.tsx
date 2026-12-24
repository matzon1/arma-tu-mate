"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui";
import { WATER, type MateId, type Yerba } from "@/domain/catalog";
import { useRoutes, useTexts } from "@/i18n/client";

/** Ficha de una yerba: historia, gusto, tipo y temperatura. */
export function YerbaCard({ mateId, yerba }: { mateId: MateId; yerba: Yerba }) {
  const routes = useRoutes();
  const { yerba: t, yerbas } = useTexts();
  const { history, taste, type, water: why } = yerbas[yerba.id];
  const water = WATER[yerba.id];
  return (
    <section
      aria-label={t.card(yerba.name)}
      className="flex max-h-[50dvh] w-full flex-col rounded-2xl bg-noche/90 landscape:max-h-full"
    >
      <div
        tabIndex={0}
        role="group"
        aria-label={t.details}
        className="pointer-events-auto min-h-0 overflow-y-auto overscroll-contain rounded-t-2xl px-4 pt-4 text-lg leading-snug sm:px-5 sm:pt-5 short:px-4 short:pt-3 short:text-[0.9rem] short:leading-snug"
      >
        <p>{history}</p>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 short:mt-2 short:gap-y-1">
          <Row term={t.taste}>{taste}</Row>
          <Row term={t.type}>{type}</Row>
          <Row term={t.water}>
            <span className="block text-2xl leading-tight font-bold short:text-lg short:leading-tight">
              {water ? t.range(water.from, water.to) : t.cold}
            </span>
            {why}
          </Row>
        </dl>
      </div>
      <div className="p-3 sm:p-4 short:p-3">
        <Link href={routes.matear(mateId, yerba.id)} className={`${buttonStyles()} w-full`}>
          {t.prepare(yerba.name)}
        </Link>
      </div>
    </section>
  );
}

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <>
      <dt className="font-bold">{term}</dt>
      <dd>{children}</dd>
    </>
  );
}
