import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allPairings, findPairing } from "@/domain/catalog";
import { Matear } from "@/features/matear/Matear";
import { getI18n, translated } from "@/i18n/server";

type Props = PageProps<"/[lang]/matear/[mateId]/[yerbaId]">;

export const dynamicParams = false;

export function generateStaticParams() {
  return allPairings().map(({ mate, yerba }) => ({
    mateId: mate.id,
    yerbaId: yerba.id,
  }));
}

async function resolvePairing(params: Props["params"]) {
  const { mateId, yerbaId } = await params;
  return findPairing(mateId, yerbaId) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { mate, yerba } = await resolvePairing(params);
  const { t, routes } = await getI18n();
  const { name, inline } = t.mates[mate.id];
  return {
    title: yerba.preparation === "terere" ? name : t.table.yerbaInMate(yerba.name, inline),
    alternates: translated(routes.matear(mate.id, yerba.id), (to) => to.matear(mate.id, yerba.id)),
  };
}

export default async function MatearPage({ params }: Props) {
  const { mate, yerba } = await resolvePairing(params);
  return <Matear key={`${mate.id}/${yerba.id}`} mate={mate} yerba={yerba} />;
}
