import type { Metadata } from "next";
import { Credit, Overlay } from "@/components/ui";
import { MateList } from "@/features/mates/MateList";
import { AtStation } from "@/game/AtStation";
import { getI18n, translated } from "@/i18n/server";

/** Un archivo que no existe (`/algo.txt`) no es un idioma. */
export const dynamicParams = false;

export async function generateMetadata(): Promise<Metadata> {
  const { routes } = await getI18n();
  return { alternates: translated(routes.home(), (to) => to.home()) };
}

export default async function HomePage() {
  const { t } = await getI18n();
  return (
    <Overlay layout="bottom" title={t.site.name} subtitle={t.home.subtitle} footer={<Credit />}>
      <AtStation station="mates" />
      <MateList />
    </Overlay>
  );
}
