"use server";

import { parseName } from "@/domain/name";
import { isLang, TEXTS, type Texts } from "@/i18n";
import { deleteUser, parseEmail, redeemCode, requestCode } from "@/server/accounts";
import { database } from "@/server/database";
import { codeLetter } from "@/server/letters";
import { mailMode, sendMail } from "@/server/mail";
import { currentUser, endSession, startSession, visitorIp } from "@/server/session";

export interface Account {
  name: string;
  email: string;
}

/** Qué salió mal; la pantalla lo cuenta en su idioma. */
type Problem = keyof Texts["account"]["errors"];

export interface CodeStep {
  /** Mail al que se mandó el código: ya se puede escribir. */
  sentTo?: string;
  error?: Problem;
  /** Solo en desarrollo, cuando no hay correo configurado. */
  testCode?: string;
}

export interface EnterStep {
  account?: Account;
  error?: Problem;
}

/** `canMail`: si este sitio puede mandar mails. Sin eso, las cuentas no sirven para nada. */
export async function whoAmI(): Promise<{ account: Account | null; canMail: boolean }> {
  const user = await currentUser();
  return { account: user && { name: user.name, email: user.email }, canMail: mailMode() !== "apagado" };
}

export async function askCode(_: CodeStep, form: FormData): Promise<CodeStep> {
  const name = parseName(form.get("nombre"));
  const email = parseEmail(form.get("mail"));
  if (!name) return { error: "nombre" };
  if (!email) return { error: "mail" };
  const mode = mailMode();
  if (mode === "apagado") return { error: "apagado" };

  const request = requestCode(database(), { email, name, ip: await visitorIp() });
  if (!request.ok) return { error: request.reason };
  try {
    const lang = form.get("idioma");
    await sendMail(codeLetter(TEXTS[isLang(lang) ? lang : "es"], { to: email, name, code: request.code }));
  } catch (error) {
    console.error("No salió el mail con el código:", error);
    return { error: "envio" };
  }
  return { sentTo: email, ...(mode === "prueba" && { testCode: request.code }) };
}

export async function enter(_: EnterStep, form: FormData): Promise<EnterStep> {
  const email = parseEmail(form.get("mail"));
  const code = String(form.get("codigo") ?? "").replace(/\s/g, "");
  const opened = email && /^\d{6}$/.test(code) ? redeemCode(database(), { email, code }) : null;
  if (!opened) return { error: "codigo" };
  await startSession(opened.token);
  return { account: { name: opened.user.name, email: opened.user.email } };
}

export async function signOut() {
  await endSession();
}

export async function deleteAccount() {
  const user = await currentUser();
  if (user) deleteUser(database(), user.id);
  await endSession();
}
