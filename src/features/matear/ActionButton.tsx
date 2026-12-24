"use client";

import { Button } from "@/components/ui";
import { useGame } from "@/game/store";
import type { HeldAction } from "@/game/types";
import { useTexts } from "@/i18n/client";

interface ActionButtonProps {
  action: HeldAction;
  label: string;
  disabled?: boolean;
  variant?: "primary" | "secondary";
}

/** Lo mismo que tocar el objeto en la mesa: arranca sola y otro toque la frena. */
export function ActionButton({ action, label, disabled, variant }: ActionButtonProps) {
  const t = useTexts().table;
  const isRunning = useGame((s) => s.held?.action === action);
  return (
    <Button
      variant={variant}
      disabled={disabled && !isRunning}
      onClick={() => {
        const { press, release } = useGame.getState();
        press(action);
        release();
      }}
    >
      {isRunning ? t.stop : label}
    </Button>
  );
}
