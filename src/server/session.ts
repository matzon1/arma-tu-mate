import "server-only";
import { cookies, headers } from "next/headers";
import { closeSession, findUser, SESSION_LIFE, type User } from "./accounts";
import { database } from "./database";

const COOKIE = "mate-sesion";

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? findUser(database(), token) : null;
}

export async function startSession(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !siteUrl().startsWith("http://localhost"),
    maxAge: SESSION_LIFE / 1000,
    path: "/",
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) closeSession(database(), token);
  jar.delete(COOKIE);
}

/** La dirección que ve el proxy de adelante; es la última que se agrega. */
export async function visitorIp() {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
}

/** Dirección pública, para los enlaces de los mails. No se deduce del pedido: se podría falsear. */
export function siteUrl() {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
}
