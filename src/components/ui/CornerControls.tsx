import { AudioControls } from "./AudioControls";
import { LangSwitch } from "./LangSwitch";

/** Lo que está en todas las pantallas, arriba a la derecha: sonido, música e idioma. */
export const CornerControls = () => (
  <aside className="interfaz fixed top-3 right-3 z-30 flex flex-col items-end gap-2 landscape:flex-row-reverse landscape:items-center sm:top-5 sm:right-6">
    <AudioControls />
    <LangSwitch />
  </aside>
);
