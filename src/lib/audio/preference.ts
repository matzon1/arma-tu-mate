import { useSyncExternalStore } from "react";

/** Algo que se prende y se apaga, y que el navegador recuerda. Arranca prendido. */
function createSwitch(storageKey: string) {
  const listeners = new Set<() => void>();
  let isOn: boolean | null = null;

  const read = () => {
    if (isOn === null) {
      try {
        isOn = localStorage.getItem(storageKey) !== "no";
      } catch {
        isOn = true;
      }
    }
    return isOn;
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return {
    set(next: boolean) {
      isOn = next;
      try {
        localStorage.setItem(storageKey, next ? "si" : "no");
      } catch {
        // Sin almacenamiento, la preferencia dura lo que dura la visita.
      }
      listeners.forEach((listener) => listener());
    },
    isOn: read,
    use: () => useSyncExternalStore(subscribe, read, () => true),
  };
}

/** Apaga todo, también la música. */
const sound = createSwitch("arma-tu-mate:sonido");
const music = createSwitch("arma-tu-mate:musica");

export const setSoundEnabled = sound.set;
export const useSoundEnabled = sound.use;
export const isSoundEnabled = sound.isOn;
export const setMusicEnabled = music.set;
export const useMusicEnabled = music.use;
export const isMusicEnabled = music.isOn;
