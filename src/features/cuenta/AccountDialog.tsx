"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useTexts } from "@/i18n/client";
import { SharePanel } from "@/features/compartir/SharePanel";
import { AccountPanel } from "./AccountPanel";
import { whoAmI, type Account } from "./actions";
import { useDialog, type DialogView } from "./dialog";
import { SignUp } from "./SignUp";

/** Ventana de la cuenta y de compartir. Vive en el layout, sobre cualquier pantalla. */
export function AccountDialog() {
  const view = useDialog((s) => s.view);
  const close = useDialog((s) => s.close);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (view) dialog.current?.showModal();
    else dialog.current?.close();
  }, [view]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="titulo-cuenta"
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      // Las teclas son para el formulario: que no giren el mate ni cambien de pantalla.
      onKeyDown={(event: KeyboardEvent) => event.stopPropagation()}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(28rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl bg-noche text-crema backdrop:bg-noche/60"
    >
      {view && <Content view={view} onClose={close} />}
    </dialog>
  );
}

function Content({ view, onClose }: { view: DialogView; onClose: () => void }) {
  const { account: t, share, site } = useTexts();
  /** `undefined`: todavía no se sabe. */
  const [account, setAccount] = useState<Account | null | undefined>(undefined);
  const [canMail, setCanMail] = useState(false);
  const [isLost, setIsLost] = useState(false);
  useEffect(() => {
    let isOpen = true;
    whoAmI().then(
      (found) => {
        if (!isOpen) return;
        setCanMail(found.canMail);
        setAccount(found.account);
      },
      () => isOpen && setIsLost(true),
    );
    return () => {
      isOpen = false;
    };
  }, []);

  const isSharing = view.kind === "compartir";
  return (
    <div className="p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id="titulo-cuenta" className="text-3xl leading-none">
          {isSharing ? share.title : account === null && canMail ? t.signUp : t.open}
        </h2>
        <button
          type="button"
          aria-label={site.close}
          onClick={onClose}
          className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-xl hover:bg-crema/15"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-current stroke-2" strokeLinecap="round">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      {isSharing ? (
        <SharePanel
          recipe={view.recipe}
          wantsMail={view.byMail}
          account={account}
          canMail={canMail}
          onEnter={setAccount}
        />
      ) : isLost ? (
        <p role="alert" className="text-lg leading-snug">{t.offline}</p>
      ) : account === undefined ? (
        <p role="status" className="text-lg">{t.looking}</p>
      ) : !canMail ? (
        <p className="text-lg leading-snug">{t.errors.apagado}</p>
      ) : account === null ? (
        <div className="grid gap-3">
          <p className="text-lg leading-snug">{t.why}</p>
          <SignUp onEnter={setAccount} />
        </div>
      ) : (
        <AccountPanel account={account} onLeave={() => setAccount(null)} />
      )}
    </div>
  );
}
