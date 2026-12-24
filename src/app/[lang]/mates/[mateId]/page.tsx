import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Overlay } from "@/components/ui";
import { findMate, MATES } from "@/domain/catalog";
import { MateArrows } from "@/features/mates/MateArrows";
import { MateDetail } from "@/features/mates/MateDetail";
import { AtStation } from "@/game/AtStation";
import { getI18n, translated } from "@/i18n/server";

type Props = PageProps<"/[lang]/mates/[mateId]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return MATES.map(({ id }) => ({ mateId: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const mate = findMate((await params).mateId);
  if (!mate) return {};
  const { t, routes } = await getI18n();
  const { name, description } = t.mates[mate.id];
  return { title: name, description, alternates: translated(routes.mate(mate.id), (to) => to.mate(mate.id)) };
}

export default async function MatePage({ params }: Props) {
  const mate = findMate((await params).mateId);
  if (!mate) notFound();
  const { t, routes } = await getI18n();

  return (
    <Overlay
      layout="dock"
      title={t.mates[mate.id].name}
      back={{ href: routes.home(), label: t.mate.back, onEscape: true }}
      extra={<MateArrows mateId={mate.id} />}
    >
      <AtStation station="mate" mateId={mate.id} />
      <MateDetail mate={mate} />
    </Overlay>
  );
}
