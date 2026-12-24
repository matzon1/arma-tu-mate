"use client";

import { useEffect } from "react";
import { isMusicEnabled, isSoundEnabled, music, useMusicEnabled, useSoundEnabled } from "@/lib/audio";
import { useGame } from "./store";

/** Bien de fondo: por debajo de los ruidos de la mesa. */
const LEVEL = 0.3;
/** Mientras se ceba, se toma o se echa yerba, se corre a un costado. */
const ASIDE = 0.16;
/** El navegador deja sonar recién después de uno de estos. */
const TOUCHES = ["click", "pointerup", "keydown"] as const;

/** Música tranquila desde el primer toque, mientras la pestaña esté a la vista. */
export function useMusic() {
  const isSoundOn = useSoundEnabled();
  const isMusicOn = useMusicEnabled();
  const isEnabled = isSoundOn && isMusicOn;

  useEffect(() => {
    // Recién cargada la página todavía no se leyó lo guardado: sin mirarlo, se escaparía un pedacito.
    if (!isEnabled || !isSoundEnabled() || !isMusicEnabled()) return;
    let isAllowed = navigator.userActivation?.hasBeenActive ?? false;
    const update = () => {
      if (!isAllowed) return;
      if (document.hidden) music.fadeTo(0, 0.4);
      else music.fadeTo(useGame.getState().held ? ASIDE : LEVEL, 2.5);
    };
    const allow = () => {
      isAllowed = true;
      forget();
      update();
    };
    const forget = () => TOUCHES.forEach((touch) => window.removeEventListener(touch, allow, true));
    if (!isAllowed) TOUCHES.forEach((touch) => window.addEventListener(touch, allow, true));
    update();
    const unsubscribe = useGame.subscribe((now, before) => {
      if ((now.held === null) !== (before.held === null)) update();
    });
    document.addEventListener("visibilitychange", update);
    return () => {
      forget();
      unsubscribe();
      document.removeEventListener("visibilitychange", update);
      if (isAllowed) music.fadeTo(0, 0.6);
    };
  }, [isEnabled]);
}
