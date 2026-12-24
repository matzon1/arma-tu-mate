import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles, Credit, Overlay } from "@/components/ui";
import { parseRecipe } from "@/domain/recipe";
import { InvitationCard } from "@/features/compartir/InvitationCard";
import { AtStation } from "@/game/AtStation";
import { recipeInWords } from "@/i18n/recipe";
import { getI18n } from "@/i18n/server";
import { COVER } from "@/lib/cover";

type Props = PageProps<"/[lang]/invitacion/[mateId]/[yerbaId]">;

/** Todo viene en el enlace, y ahí puede haber cualquier cosa: se usa solo lo que tiene sentido. */
async function readRecipe({ params, searchParams }: Props) {
  const [{ mateId, yerbaId }, query] = await Promise.all([params, searchParams]);
  return parseRecipe({ ...query, mate: mateId, yerba: yerbaId });
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const [recipe, { t }] = await Promise.all([readRecipe(props), getI18n()]);
  const robots = { index: false };
  if (!recipe) return { title: t.invitation.brokenTitle, robots };
  const { title } = t.invitation;
  const description = `${recipeInWords(t, recipe)}.`;
  return { title, description, robots, openGraph: { siteName: t.site.name, title, description, images: COVER } };
}

export default async function InvitationPage(props: Props) {
  const [recipe, { t, routes }] = await Promise.all([readRecipe(props), getI18n()]);
  if (!recipe) {
    const { brokenTitle, brokenText, brokenAction } = t.invitation;
    return (
      <Overlay layout="bottom" title={brokenTitle} subtitle={brokenText}>
        <AtStation station="mates" />
        <div className="text-center">
          <Link href={routes.home()} className={buttonStyles()}>
            {brokenAction}
          </Link>
        </div>
      </Overlay>
    );
  }
  return (
    <Overlay layout="card" title={t.invitation.title} footer={<Credit />}>
      <AtStation station="invitacion" mateId={recipe.mateId} yerbaId={recipe.yerbaId} preset={recipe} />
      <InvitationCard recipe={recipe} />
    </Overlay>
  );
}
