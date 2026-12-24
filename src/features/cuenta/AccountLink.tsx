"use client";

import { buttonStyles } from "@/components/ui";
import { useTexts } from "@/i18n/client";
import { useDialog } from "./dialog";

export function AccountLink() {
  const { account } = useTexts();
  const open = useDialog((s) => s.open);
  return (
    <button type="button" onClick={() => open({ kind: "cuenta" })} className={`${buttonStyles("quiet")} -ml-3`}>
      {account.open}
    </button>
  );
}
