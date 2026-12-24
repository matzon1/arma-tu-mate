"use client";

import { Button } from "@/components/ui";
import { useGame } from "@/game/store";
import { useTexts } from "@/i18n/client";

/** Se arruinó el mate: qué pasó y otra oportunidad. */
export function FailurePanel() {
  const t = useTexts().table;
  const failure = useGame((s) => s.session.failure);
  const preparation = useGame((s) => s.session.preparation);
  const dispatch = useGame((s) => s.dispatch);
  if (!failure) return null;
  return (
    <div className="grid gap-4">
      <p role="alert" className="text-lg leading-snug">
        {t.failures[failure][preparation]}
      </p>
      <Button onClick={() => dispatch({ type: "reintentar" })}>{t.retry}</Button>
    </div>
  );
}
