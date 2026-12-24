"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, Field } from "@/components/ui";
import { useLang, useTexts } from "@/i18n/client";
import { askCode, enter, type Account } from "./actions";

/** Registro sin contraseña: nombre, mail y un código que llega por correo. */
export function SignUp({ onEnter }: { onEnter: (account: Account) => void }) {
  const lang = useLang();
  const { account: t } = useTexts();
  const [step, ask, isAsking] = useActionState(askCode, {});
  // Para corregir el mail se vuelve al primer paso sin perder lo escrito.
  const [dismissed, setDismissed] = useState<object | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  if (step.sentTo && dismissed !== step) {
    return (
      <CodeForm
        email={step.sentTo}
        testCode={step.testCode}
        onEnter={onEnter}
        onBack={() => setDismissed(step)}
      />
    );
  }
  return (
    <form action={ask} className="grid gap-4">
      <input type="hidden" name="idioma" value={lang} />
      <p className="text-lg leading-snug">{t.codeByMail}</p>
      <Field
        label={t.name}
        name="nombre"
        autoComplete="given-name"
        maxLength={40}
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Field
        label={t.email}
        name="mail"
        type="email"
        autoComplete="email"
        maxLength={254}
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={isAsking || !step.error ? undefined : t.errors[step.error]}
      />
      <Button type="submit" disabled={isAsking}>
        {isAsking ? t.asking : t.askCode}
      </Button>
      <p className="leading-snug">{t.privacy}</p>
    </form>
  );
}

interface CodeFormProps {
  email: string;
  testCode?: string;
  onEnter: (account: Account) => void;
  onBack: () => void;
}

function CodeForm({ email, testCode, onEnter, onBack }: CodeFormProps) {
  const { account: t } = useTexts();
  const [step, submit, isPending] = useActionState(enter, {});
  const [code, setCode] = useState("");
  const { account } = step;
  useEffect(() => {
    if (account) onEnter(account);
  }, [account, onEnter]);

  return (
    <form action={submit} className="grid gap-4">
      <p className="text-lg leading-snug">
        {t.codeSentTo} <strong className="break-words">{email}</strong>.
      </p>
      {testCode && (
        <p className="rounded-xl bg-crema/15 px-3.5 py-2.5 leading-snug">
          {t.testCode} <strong>{testCode}</strong>.
        </p>
      )}
      <input type="hidden" name="mail" value={email} />
      <Field
        label={t.code}
        name="codigo"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,8}"
        title={t.codeFormat}
        maxLength={8}
        required
        autoFocus
        value={code}
        onChange={(event) => setCode(event.target.value)}
        error={isPending || !step.error ? undefined : t.errors[step.error]}
      />
      <Button type="submit" disabled={isPending || account !== undefined}>
        {t.enter}
      </Button>
      <Button variant="quiet" onClick={onBack}>
        {t.otherEmail}
      </Button>
    </form>
  );
}
