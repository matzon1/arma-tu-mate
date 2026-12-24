import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Overlay } from "@/components/ui";
import { allPairings, findPairing } from "@/domain/catalog";
import { YerbaCard } from "@/features/yerbas/YerbaCard";
import { AtStation } from "@/game/AtStation";
import { getI18n, translated } from "@/i18n/server";

type Props = PageProps<"/[lang]/yerbas/[mateId]/[yerbaId]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return allPairings()
    .filter(({ mate }) => mate.id !== "terere")
    .map(({ mate, yerba }) => ({ mateId: mate.id, yerbaId: yerba.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { mateId, yerbaId } = await params;
  const pairing = findPairing(mateId, yerbaId);
  if (!pairing) return {};
  const { mate, yerba } = pairing;
  const { t, routes } = await getI18n();
  return {
    title: yerba.name,
    description: t.yerbas[yerba.id].history,
    alternates: translated(routes.yerba(mate.id, yerba.id), (to) => to.yerba(mate.id, yerba.id)),
  };
}

export default async function YerbaPage({ params }: Props) {
  const { mateId, yerbaId } = await params;
  const pairing = findPairing(mateId, yerbaId);
  if (!pairing) notFound();
  const { mate, yerba } = pairing;
  const { t, routes } = await getI18n();

  return (
    <Overlay
      layout="card"
      title={yerba.name}
      back={{ href: routes.yerbas(mate.id), label: t.yerba.others, onEscape: true }}
    >
      <AtStation station="yerba" mateId={mate.id} yerbaId={yerba.id} countryId={yerba.countryId} />
      <YerbaCard mateId={mate.id} yerba={yerba} />
    </Overlay>
  );
}
