import { useState } from "react";
import type { Recipe } from "@/domain/recipe";
import { useRoutes, useTexts } from "@/i18n/client";
import { shareLink, type Shared } from "@/lib/share";

/** Arma el enlace de un mate y lo comparte. */
export function useInvitation() {
  const routes = useRoutes();
  const { share: t } = useTexts();
  const [result, setResult] = useState<Shared>("nada");
  const [url, setUrl] = useState("");

  const send = async (recipe: Recipe, from?: string) => {
    const link = window.location.origin + routes.invitacion(recipe, from);
    setUrl(link);
    setResult(await shareLink(link, t.message));
  };
  return { send, result, url };
}
