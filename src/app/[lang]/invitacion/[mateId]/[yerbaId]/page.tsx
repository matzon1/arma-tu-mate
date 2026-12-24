import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles, Credit, LangSwitch, Overlay } from "@/components/ui";
import { parseName } from "@/domain/name";
import { parseRecipe } from "@/domain/recipe";
import { InvitationCard } from "@/features/compartir/InvitationCard";
import { AtStation } from "@/game/AtStation";
import { recipeInWords } from "@/i18n/recipe";
import { getI18n } from "@/i18n/server";
import { COVER } from "@/lib/cover";
import { FROM_PARAM } from "@/lib/routes";

type Props = PageProps<"/[lang]/invitacion/[mateId]/[yerbaId]">;

/** Todo viene en el enlace, y ahí puede haber cualquier cosa: se usa solo lo que tiene sentido. */
async function read({ params, searchParams }: Props) {
  const [{ mateId, yerbaId }, query] = await Promise.all([params, searchParams]);
  return {
    recipe: parseRecipe({ ...query, mate: mateId, yerba: yerbaId }),
    from: parseName(query[FROM_PARAM]),
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const [{ recipe, from }, { t }] = await Promise.all([read(props), getI18n()]);
  const robots = { index: false };
  if (!recipe) return { title: t.invitation.brokenTitle, robots };
  const title = t.invitation.title(from);
  const description = `${recipeInWords(t, recipe)}.`;
  return { title, description, robots, openGraph: { siteName: t.site.name, title, description, images: COVER } };
}

export default async function InvitationPage(props: Props) {
  const [{ recipe, from }, { t, routes }] = await Promise.all([read(props), getI18n()]);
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
    <Overlay
      layout="card"
      title={t.invitation.title(from)}
      extra={
        <div className="flex">
          <LangSwitch />
        </div>
      }
    >
      <AtStation station="mate" mateId={recipe.mateId} />
      <div className="w-full">
        <InvitationCard recipe={recipe} />
        <Credit />
      </div>
    </Overlay>
  );
}
