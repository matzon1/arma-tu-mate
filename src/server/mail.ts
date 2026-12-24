import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import { dataDir } from "./database";

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * - `smtp`: hay un correo configurado y los mails salen.
 * - `prueba`: en desarrollo, sin correo, quedan en `datos/correo`.
 * - `apagado`: en producción sin configurar no se manda nada. Hace falta también la dirección
 *   del sitio: sin ella los enlaces de los mails no llevarían a ningún lado.
 */
export type MailMode = "smtp" | "prueba" | "apagado";

export function mailMode(): MailMode {
  const { SMTP_URL, MAIL_FROM, SITE_URL, NODE_ENV } = process.env;
  const isProduction = NODE_ENV === "production";
  if (SMTP_URL && MAIL_FROM && (SITE_URL || !isProduction)) return "smtp";
  return isProduction ? "apagado" : "prueba";
}

let transport: Transporter | null = null;

export async function sendMail(mail: Mail) {
  const mode = mailMode();
  if (mode === "apagado") throw new Error("Falta configurar SMTP_URL, MAIL_FROM y SITE_URL");
  if (mode === "prueba") {
    const folder = path.join(dataDir(), "correo");
    await mkdir(folder, { recursive: true });
    const name = `${new Date().toISOString().replace(/[:.]/g, "-")}.html`;
    await writeFile(path.join(folder, name), `<!-- Para: ${mail.to} | ${mail.subject} -->\n${mail.html}`);
    return;
  }
  transport ??= nodemailer.createTransport(process.env.SMTP_URL!);
  await transport.sendMail({ from: process.env.MAIL_FROM, ...mail });
}
