import type { Recipe } from "@/domain/recipe";
import type { Texts } from "@/i18n";
import { recipeInWords } from "@/i18n/recipe";
import type { Mail } from "./mail";

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/** Papel de carta: tablas y estilos en línea, que es lo que entienden los correos. */
const sheet = (body: string) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#1d120c">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fdf1dc;border-radius:16px">
<tr><td style="padding:32px;font-family:Georgia,serif;font-size:18px;line-height:1.5;color:#1d120c">
${body}
</td></tr></table></td></tr></table></body></html>`;

export function codeLetter({ letters: t }: Texts, { to, name, code }: { to: string; name: string; code: string }): Mail {
  return {
    to,
    subject: t.codeSubject(code),
    text: `${t.hello(name)}\n\n${t.codeIs} ${code}\n\n${t.codeNote}`,
    html: sheet(`<p style="margin:0 0 16px">${escape(t.hello(name))} ${t.codeIs}</p>
<p style="margin:0 0 16px;font-size:40px;font-weight:bold;letter-spacing:6px">${code}</p>
<p style="margin:0">${t.codeNote}</p>`),
  };
}

export interface InvitationMail {
  to: string;
  from: string;
  recipe: Recipe;
  url: string;
}

export function invitationLetter(t: Texts, { to, from, recipe, url }: InvitationMail): Mail {
  const title = t.invitation.title(from);
  const what = `${recipeInWords(t, recipe)}.`;
  const { invitation, accept, invitationNote } = t.letters;
  return {
    to,
    subject: title,
    text: `${invitation(from)}\n${what}\n\n${accept}: ${url}\n\n${invitationNote(from)}`,
    html: sheet(`<p style="margin:0 0 8px;font-size:28px;font-weight:bold;line-height:1.2">${escape(title)}</p>
<p style="margin:0 0 24px">${escape(what)}</p>
<p style="margin:0 0 24px"><a href="${escape(url)}" style="display:inline-block;background:#1d120c;color:#fdf1dc;padding:14px 24px;border-radius:12px;text-decoration:none;font-weight:bold">${accept}</a></p>
<p style="margin:0;font-size:14px">${escape(invitationNote(from))}</p>`),
  };
}
