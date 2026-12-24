import type { Metadata } from "next";
import { Credit, LangSwitch, Overlay } from "@/components/ui";
import { AccountLink } from "@/features/cuenta/AccountLink";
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
    <Overlay
      layout="bottom"
      title={t.site.name}
      subtitle={t.home.subtitle}
      extra={
        <div className="flex gap-1">
          <AccountLink />
          <LangSwitch />
        </div>
      }
    >
      <AtStation station="mates" />
      <MateList />
      <Credit />
    </Overlay>
  );
}
