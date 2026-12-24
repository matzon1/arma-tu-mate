import Link from "next/link";
import { buttonStyles, Overlay } from "@/components/ui";
import { AtStation } from "@/game/AtStation";
import { getI18n } from "@/i18n/server";

export default async function NotFound() {
  const { t, routes } = await getI18n();
  const { title, subtitle, action } = t.notFound;
  return (
    <Overlay layout="bottom" title={title} subtitle={subtitle}>
      <AtStation station="mates" />
      <div className="text-center">
        <Link href={routes.home()} className={buttonStyles()}>
          {action}
        </Link>
      </div>
    </Overlay>
  );
}
