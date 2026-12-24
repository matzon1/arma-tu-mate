import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Overlay } from "@/components/ui";
import { findMate, MATES } from "@/domain/catalog";
import { AtShelf } from "@/features/yerbas/AtShelf";
import { YerbaPicker } from "@/features/yerbas/YerbaPicker";
import { getI18n, translated } from "@/i18n/server";

type Props = PageProps<"/[lang]/yerbas/[mateId]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return MATES.filter(({ id }) => id !== "terere").map(({ id }) => ({ mateId: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const mate = findMate((await params).mateId);
  if (!mate) return {};
  const { t, routes } = await getI18n();
  return { title: t.yerba.title, alternates: translated(routes.yerbas(mate.id), (to) => to.yerbas(mate.id)) };
}

export default async function YerbasPage({ params }: Props) {
  const mate = findMate((await params).mateId);
  if (!mate) notFound();
  const { t, routes } = await getI18n();

  return (
    <Overlay
      title={t.yerba.title}
      subtitle={t.mates[mate.id].name}
      back={{ href: routes.home(), label: t.yerba.back }}
    >
      <Suspense>
        <AtShelf mate={mate} />
      </Suspense>
      <YerbaPicker mateId={mate.id} />
    </Overlay>
  );
}
