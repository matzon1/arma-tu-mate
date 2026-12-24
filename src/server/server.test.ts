import { beforeEach, describe, expect, it } from "vitest";
import { parseName } from "@/domain/name";
import type { Recipe } from "@/domain/recipe";
import { TEXTS } from "@/i18n";
import { closeSession, deleteUser, findUser, parseEmail, redeemCode, requestCode, SESSION_LIFE } from "./accounts";
import { openDatabase, sweep, type Database } from "./database";
import { codeLetter, invitationLetter } from "./letters";
import { canWriteTo, DAY, HOUR, MINUTE } from "./limits";

const T = 1_800_000_000_000;
const ana = { email: "ana@ejemplo.com", name: "Ana", ip: "10.0.0.1" };
const recipe: Recipe = {
  mateId: "argentino", yerbaId: "baldo", temperature: 70, shape: "montanita", servingMl: 40,
};
let db: Database;

beforeEach(() => {
  db = openDatabase(":memory:");
});

const codeFor = (who = ana, now = T) => {
  const answer = requestCode(db, who, now);
  if (!answer.ok) throw new Error(answer.reason);
  return answer.code;
};
const wrong = (code: string) => String((Number(code) + 1) % 1_000_000).padStart(6, "0");
const enter = (who = ana, now = T) => redeemCode(db, { email: who.email, code: codeFor(who, now) }, now)!;

describe("datos que escribe la gente", () => {
  it.each(["ana@ejemplo.com", "  Ana.Paz+mate@Correo.com.ar "])("acepta %j", (email) => {
    expect(parseEmail(email)).toBe(email.trim().toLowerCase());
  });
  it.each(["", "ana", "ana@ejemplo", "a@b.com, c@d.com", "ana@b.com\nBcc: x@y.com", "<a@b.com>", null])(
    "rechaza el mail %j",
    (email) => expect(parseEmail(email)).toBeNull(),
  );
  it.each(["Ana", "José Ñandú", "D’Angelo", "Ana-Paz"])("acepta el nombre %j", (name) => {
    expect(parseName(name)).toBe(name);
  });
  it.each(["", " ", "www.trampa.com", "<b>Ana</b>", "Ana\u0000", "a".repeat(41), "123", null, ["Ana"]])(
    "rechaza el nombre %j",
    (name) => expect(parseName(name)).toBeNull(),
  );
});

describe("registro", () => {
  it("con el código se crea la cuenta y queda la sesión abierta", () => {
    const { user, token } = enter();
    expect(user).toMatchObject({ name: "Ana", email: ana.email });
    expect(findUser(db, token, T)).toEqual(user);
    expect(findUser(db, "otro", T)).toBeNull();
    expect(findUser(db, token, T + SESSION_LIFE + 1)).toBeNull();
  });

  it("volver con el mismo mail entra a la misma cuenta", () => {
    const first = enter();
    const second = enter({ ...ana, name: "Ana Paz" }, T + HOUR);
    expect(second.user).toEqual({ ...first.user, name: "Ana Paz" });
  });

  it("el código sirve una sola vez y vence", () => {
    const code = codeFor();
    expect(redeemCode(db, { email: ana.email, code }, T)).not.toBeNull();
    expect(redeemCode(db, { email: ana.email, code }, T)).toBeNull();
    const late = codeFor(ana, T + MINUTE);
    expect(redeemCode(db, { email: ana.email, code: late }, T + 12 * MINUTE)).toBeNull();
  });

  it("a los cinco intentos fallidos el código deja de servir", () => {
    const code = codeFor();
    for (let i = 0; i < 4; i++) expect(redeemCode(db, { email: ana.email, code: wrong(code) }, T)).toBeNull();
    expect(redeemCode(db, { email: "beto@ejemplo.com", code }, T)).toBeNull();
    expect(redeemCode(db, { email: ana.email, code: wrong(code) }, T)).toBeNull();
    expect(redeemCode(db, { email: ana.email, code }, T)).toBeNull();
  });

  it("no guarda ni el código ni la sesión a la vista", () => {
    const code = codeFor();
    expect(JSON.stringify(db.prepare("SELECT * FROM codes").all())).not.toContain(code);
    const { token } = redeemCode(db, { email: ana.email, code }, T)!;
    expect(JSON.stringify(db.prepare("SELECT * FROM sessions").all())).not.toContain(token);
  });

  it("frena a quien pide códigos sin parar", () => {
    codeFor();
    expect(requestCode(db, ana, T + 1000)).toEqual({ ok: false, reason: "espera" });
    for (let i = 1; i < 6; i++) codeFor(ana, T + i * MINUTE);
    expect(requestCode(db, ana, T + 7 * MINUTE)).toEqual({ ok: false, reason: "limite" });
    expect(requestCode(db, ana, T + 2 * HOUR).ok).toBe(true);
    for (let i = 0; i < 40; i++) requestCode(db, { ...ana, email: `x${i}@ejemplo.com` }, T + 3 * HOUR);
    expect(requestCode(db, { ...ana, email: "nuevo@ejemplo.com" }, T + 3 * HOUR)).toEqual({ ok: false, reason: "limite" });
  });

  it("salir cierra solo esa sesión; borrar la cuenta se lleva todo", () => {
    const first = enter();
    const second = enter(ana, T + HOUR);
    closeSession(db, first.token);
    expect(findUser(db, first.token, T)).toBeNull();
    expect(findUser(db, second.token, T)).not.toBeNull();
    deleteUser(db, first.user.id);
    expect(findUser(db, second.token, T)).toBeNull();
  });
});

describe("invitaciones por mail", () => {
  it("limita los mails por día y por persona, sin guardar la dirección", () => {
    const { user } = enter();
    for (let i = 0; i < 3; i++) expect(canWriteTo(db, user.id, "beto@ejemplo.com", T)).toBe(true);
    expect(canWriteTo(db, user.id, "beto@ejemplo.com", T)).toBe(false);
    expect(JSON.stringify(db.prepare("SELECT * FROM hits").all())).not.toContain("beto");
    for (let i = 0; i < 16; i++) canWriteTo(db, user.id, `x${i}@ejemplo.com`, T);
    expect(canWriteTo(db, user.id, "caro@ejemplo.com", T)).toBe(false);
    expect(canWriteTo(db, user.id, "caro@ejemplo.com", T + DAY + 1)).toBe(true);
  });

  it("limpia lo vencido", () => {
    enter();
    sweep(db, T + SESSION_LIFE + DAY);
    for (const table of ["codes", "sessions", "hits"])
      expect(db.prepare(`SELECT * FROM ${table}`).all()).toEqual([]);
  });
});

describe("cartas", () => {
  const url = "https://mate.test/es/invitacion/argentino/baldo?ml=40&agua=70&forma=montanita";

  it.each([
    ["es", "D'Angelo te convida un mate", "Baldo en mate argentino tradicional, a 70\u00a0°C, con montañita, 40\u00a0ml por cebada."],
    ["en", "D'Angelo is sharing a mate with you", "Baldo in a traditional Argentine mate, at 70\u00a0°C, with a montañita, 40\u00a0ml per pour."],
  ] as const)("la invitación en %s cuenta la elección y lleva el enlace", (lang, subject, what) => {
    const mail = invitationLetter(TEXTS[lang], { to: "beto@ejemplo.com", from: "D'Angelo", recipe, url });
    expect(mail.subject).toBe(subject);
    expect(mail.html).toContain("D&#39;Angelo");
    expect(mail.text).toContain(url);
    expect(mail.html).toContain(url.replaceAll("&", "&#38;"));
    for (const body of [mail.text, mail.html]) expect(body).toContain(what);
  });

  it.each(["es", "en"] as const)("el código en %s va en el asunto y en el cuerpo", (lang) => {
    const mail = codeLetter(TEXTS[lang], { to: ana.email, name: "Ana", code: "012345" });
    for (const part of [mail.subject, mail.text, mail.html]) expect(part).toContain("012345");
  });
});
