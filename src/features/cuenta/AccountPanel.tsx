"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { useTexts } from "@/i18n/client";
import { deleteAccount, signOut, type Account } from "./actions";

export function AccountPanel({ account, onLeave }: { account: Account; onLeave: () => void }) {
  const { account: t } = useTexts();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const run = (action: () => Promise<void>) =>
    startTransition(async () => {
      await action();
      onLeave();
    });

  if (isDeleting) {
    return (
      <div className="grid gap-4">
        <p className="text-lg leading-snug">{t.removeWarning}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={isPending} onClick={() => setIsDeleting(false)}>
            {t.keep}
          </Button>
          <Button disabled={isPending} onClick={() => run(deleteAccount)}>
            {t.remove}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <p className="text-lg leading-snug wrap-break-word">
        {t.signedInAs(account.name, account.email)} {t.howToShare}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" disabled={isPending} onClick={() => run(signOut)}>
          {t.signOut}
        </Button>
        <Button variant="quiet" disabled={isPending} onClick={() => setIsDeleting(true)}>
          {t.remove}
        </Button>
      </div>
    </div>
  );
}
