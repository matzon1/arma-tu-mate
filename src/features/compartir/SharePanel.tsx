"use client";

import { useActionState, useState } from "react";
import { Button, Field } from "@/components/ui";
import { parseName } from "@/domain/name";
import { recipeFields, type Recipe } from "@/domain/recipe";
import type { Account } from "@/features/cuenta/actions";
import { SignUp } from "@/features/cuenta/SignUp";
import { useLang, useTexts } from "@/i18n/client";
import { recipeInWords } from "@/i18n/recipe";
import { useHasShareMenu } from "@/lib/share";
import { mailInvitation } from "./actions";
import { useInvitation } from "./useInvitation";

interface SharePanelProps {
  recipe: Recipe;
  /** Llegó tocando "Por mail": si no se puede, hay que decirlo. */
  wantsMail?: boolean;
  /** `undefined`: todavía no se sabe. */
  account: Account | null | undefined;
  canMail: boolean;
  onEnter: (account: Account) => void;
}

/** Mandarle a un amigo el mate que uno armó: con un enlace, sin vueltas, o por mail. */
export function SharePanel({ recipe, wantsMail = false, account, canMail, onEnter }: SharePanelProps) {
  const t = useTexts();
  return (
    <div className="grid gap-5">
      <p className="text-lg leading-snug">
        <strong>{recipeInWords(t, recipe)}.</strong> {t.share.noSignUp}
      </p>
      <ShareLink recipe={recipe} knownName={account?.name} />
      {wantsMail && !canMail && account !== undefined && <p className="leading-snug">{t.share.errors.apagado}</p>}
      {canMail && account !== undefined && (
        <section className="grid gap-3 border-t border-crema/25 pt-4">
          <h3 className="text-xl leading-tight font-bold">{t.share.mailTitle}</h3>
          {account ? <MailForm recipe={recipe} /> : <MailSignUp onEnter={onEnter} />}
        </section>
      )}
    </div>
  );
}

function ShareLink({ recipe, knownName = "" }: { recipe: Recipe; knownName?: string }) {
  const { share: t } = useTexts();
  const hasShareMenu = useHasShareMenu();
  const { send, result, url } = useInvitation();
  const [typed, setTyped] = useState<string | null>(null);
  const [isWrong, setIsWrong] = useState(false);
  const name = typed ?? knownName;

  const share = () => {
    const from = parseName(name);
    const isInvalid = name.trim() !== "" && !from;
    setIsWrong(isInvalid);
    if (!isInvalid) void send(recipe, from ?? undefined);
  };
  return (
    <form
      noValidate
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        share();
      }}
    >
      <Field
        label={t.name}
        name="nombre"
        autoComplete="given-name"
        maxLength={40}
        value={name}
        onChange={(event) => setTyped(event.target.value)}
        error={isWrong ? t.nameError : undefined}
      />
      <Button type="submit">{hasShareMenu ? t.linkPhone : t.link}</Button>
      <p role="status" className="leading-snug empty:hidden">
        {result === "copiado" ? t.copied : result === "a-mano" ? t.byHand : ""}
      </p>
      {(result === "copiado" || result === "a-mano") && (
        <p className="pointer-events-auto rounded-xl bg-crema/12 px-3.5 py-2.5 text-sm break-all select-all">{url}</p>
      )}
    </form>
  );
}

function MailSignUp({ onEnter }: { onEnter: (account: Account) => void }) {
  const { share: t } = useTexts();
  const [isOpen, setIsOpen] = useState(false);
  if (isOpen) return <SignUp onEnter={onEnter} />;
  return (
    <>
      <p className="leading-snug">{t.mailNeedsAccount}</p>
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t.signUp}
      </Button>
    </>
  );
}

function MailForm({ recipe }: { recipe: Recipe }) {
  const lang = useLang();
  const { share: t } = useTexts();
  const [sent, send, isSending] = useActionState(mailInvitation, {});
  const [friend, setFriend] = useState("");
  return (
    <form action={send} className="grid gap-3">
      {Object.entries({ ...recipeFields(recipe), idioma: lang }).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Field
        label={t.friendMail}
        name="mail"
        type="email"
        maxLength={254}
        required
        value={friend}
        onChange={(event) => setFriend(event.target.value)}
        error={isSending || !sent.error ? undefined : t.errors[sent.error]}
      />
      <Button type="submit" variant="secondary" disabled={isSending}>
        {isSending ? t.sending : t.send}
      </Button>
      <p role="status" className="leading-snug empty:hidden">
        {!isSending && sent.sentTo ? (sent.isTest ? t.sentTest : t.sent)(sent.sentTo) : ""}
      </p>
    </form>
  );
}
