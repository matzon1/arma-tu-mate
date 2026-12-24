"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/ui";
import { findYerba } from "@/domain/catalog";
import type { Recipe } from "@/domain/recipe";
import { useRoutes, useTexts } from "@/i18n/client";

/** Lo que eligió el amigo, listo para probarlo igual. */
export function InvitationCard({ recipe }: { recipe: Recipe }) {
  const { mateId, yerbaId, temperature, shape, servingMl } = recipe;
  const routes = useRoutes();
  const { invitation: t, mates } = useTexts();
  return (
    <section data-girar aria-label={t.card} className="w-full rounded-2xl bg-noche/85 p-4 sm:p-5">
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-lg leading-snug">
        <Row term={t.mate}>{mates[mateId].name}</Row>
        {shape === null ? (
          <Row term={t.juice}>{t.cold}</Row>
        ) : (
          <>
            <Row term={t.yerba}>{findYerba(yerbaId)!.name}</Row>
            <Row term={t.water}>{temperature} °C</Row>
            <Row term={t.shape}>{t.shapes[shape]}</Row>
          </>
        )}
        <Row term={t.serving}>{servingMl} ml</Row>
      </dl>
      <Link href={routes.matear(mateId, yerbaId, recipe)} className={`${buttonStyles()} mt-4 w-full`}>
        {t.accept}
      </Link>
      <Link href={routes.home()} className={`${buttonStyles("quiet")} mt-1 w-full`}>
        {t.another}
      </Link>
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
