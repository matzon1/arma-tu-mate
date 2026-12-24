"use client";

import Link from "next/link";
import { buttonStyles } from "@/components/ui";
import { useRoutes, useTexts } from "@/i18n/client";

/** El tereré ya viene con su yerba: en vez de elegirla, se cuenta de dónde viene y se pasa a la jarra. */
export function TerereIntro() {
  const routes = useRoutes();
  const { mate, yerba, yerbas } = useTexts();
  const { history, taste } = yerbas["terere-paraguayo"];
  return (
    <div className="mt-3 landscape:mt-0 short:mt-2">
      <div className="grid gap-1.5 text-base leading-snug short:max-h-32 short:overflow-y-auto short:text-sm short:leading-snug">
        <p>{history}</p>
        <p>
          <strong>{yerba.taste}:</strong> {taste}
        </p>
      </div>
      <Link href={routes.matear("terere", "terere-paraguayo")} className={`${buttonStyles()} mt-3 w-full short:mt-2`}>
        {mate.toJug}
      </Link>
    </div>
  );
}
