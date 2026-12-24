/** Solo letras: el nombre viaja en enlaces y en mails, y no tiene que servir para mandar otra cosa. */
export function parseName(raw: unknown): string | null {
  const name = (typeof raw === "string" ? raw : "").trim().replace(/\s+/g, " ");
  return /^\p{L}[\p{L}\p{M}'’ -]{0,39}$/u.test(name) ? name : null;
}
