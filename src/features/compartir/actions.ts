"use server";

import { parseRecipe } from "@/domain/recipe";
import { isLang, TEXTS, type Texts } from "@/i18n";
import { routesFor } from "@/lib/routes";
import { parseEmail } from "@/server/accounts";
import { database } from "@/server/database";
import { invitationLetter } from "@/server/letters";
import { canWriteTo } from "@/server/limits";
import { mailMode, sendMail } from "@/server/mail";
import { currentUser, siteUrl } from "@/server/session";

export interface SendStep {
  sentTo?: string;
  /** Qué salió mal; la pantalla lo cuenta en su idioma. */
  error?: keyof Texts["share"]["errors"];
  /** Desarrollo sin correo configurado: el mail no salió de la computadora. */
  isTest?: boolean;
}

/** Con un enlace comparte cualquiera; para mandar mails hay que registrarse, así no sirven para molestar. */
export async function mailInvitation(_: SendStep, form: FormData): Promise<SendStep> {
  const user = await currentUser();
  if (!user) return { error: "sesion" };
  const friend = parseEmail(form.get("mail"));
  if (!friend) return { error: "mail" };
  const recipe = parseRecipe(Object.fromEntries(form));
  if (!recipe) return { error: "receta" };
  const mode = mailMode();
  if (mode === "apagado") return { error: "apagado" };
  if (!canWriteTo(database(), user.id, friend)) return { error: "limite" };
  const wanted = form.get("idioma");
  const lang = isLang(wanted) ? wanted : "es";
  try {
    const url = siteUrl() + routesFor(lang).invitacion(recipe, user.name);
    await sendMail(invitationLetter(TEXTS[lang], { to: friend, from: user.name, recipe, url }));
  } catch (error) {
    console.error("No salió la invitación:", error);
    return { error: "envio" };
  }
  return { sentTo: friend, isTest: mode === "prueba" };
}
