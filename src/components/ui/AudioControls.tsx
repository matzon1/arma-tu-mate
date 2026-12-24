"use client";

import type { ReactNode } from "react";
import { useMusic } from "@/game/useMusic";
import { useTexts } from "@/i18n/client";
import { setMusicEnabled, setSoundEnabled, useMusicEnabled, useSoundEnabled } from "@/lib/audio";

/** Sonido y música, arriba a la derecha. Sin sonido no hay música que apagar. */
export function AudioControls() {
  const { audio: t } = useTexts();
  const hasSound = useSoundEnabled();
  const hasMusic = useMusicEnabled();
  useMusic();
  return (
    <div className="fixed top-3 right-3 z-30 flex flex-col gap-2 landscape:flex-row-reverse sm:top-5 sm:right-6">
      <Toggle
        label={t.sound}
        title={hasSound ? t.soundOff : t.soundOn}
        isOn={hasSound}
        onToggle={() => setSoundEnabled(!hasSound)}
      >
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
        {hasSound ? (
          <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
        ) : (
          <path d="m16 9.5 5 5m0-5-5 5" />
        )}
      </Toggle>
      {hasSound && (
        <Toggle
          label={t.music}
          title={hasMusic ? t.musicOff : t.musicOn}
          isOn={hasMusic}
          onToggle={() => setMusicEnabled(!hasMusic)}
        >
          <path d="M9 17.5V6l10-2v11.5" />
          <ellipse cx="6.5" cy="17.5" rx="2.5" ry="2.2" fill="currentColor" />
          <ellipse cx="16.5" cy="15.5" rx="2.5" ry="2.2" fill="currentColor" />
          {!hasMusic && <path d="M4 4l16 16" />}
        </Toggle>
      )}
    </div>
  );
}

interface ToggleProps {
  label: string;
  title: string;
  isOn: boolean;
  onToggle: () => void;
  children: ReactNode;
}

const Toggle = ({ label, title, isOn, onToggle, children }: ToggleProps) => (
  <button
    type="button"
    aria-pressed={isOn}
    aria-label={label}
    title={title}
    onClick={onToggle}
    className="grid size-12 place-items-center rounded-xl bg-noche/45 text-crema hover:bg-noche/70"
  >
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  </button>
);
