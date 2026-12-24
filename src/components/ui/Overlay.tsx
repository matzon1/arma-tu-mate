import type { ReactNode } from "react";
import { BackLink, type Back } from "./BackLink";

interface OverlayProps {
  title: string;
  subtitle?: string;
  back?: Back;
  /** Algo más debajo del título. */
  extra?: ReactNode;
  /** Algo chiquito en la esquina de abajo a la izquierda. Si los controles llegan hasta ahí, suben un poco. */
  footer?: ReactNode;
  /**
   * `bottom`: siempre abajo, al centro. `panel`: abajo, o al costado en un celular
   * acostado. `dock`: igual, pero bien ancho y bajito. `card`: al costado, o en la mitad de abajo si la pantalla es alta.
   * `CameraRig` corre la escena para dejarle lugar.
   */
  layout?: keyof typeof LAYOUTS;
  children: ReactNode;
}

const BOTTOM = "mx-auto w-full max-w-3xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-6";
const SIDE_WHEN_SHORT =
  "short:absolute short:inset-y-0 short:right-0 short:flex short:w-[min(28.25rem,50vw)] short:flex-col short:justify-center short:pt-18 short:pr-7 short:pb-3 short:pl-0";
const LAYOUTS = {
  bottom: BOTTOM,
  panel: `${BOTTOM} ${SIDE_WHEN_SHORT}`,
  dock: `mx-auto w-full max-w-6xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-6 ${SIDE_WHEN_SHORT}`,
  card:
    "w-full px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] landscape:absolute landscape:inset-y-0 landscape:right-0 landscape:flex landscape:w-[min(28.25rem,50vw)] landscape:items-center landscape:py-18 landscape:pr-7 landscape:pl-0 short:pb-3",
};
/** Va debajo de los controles, y en la esquina si ahí no se pisan. */
const FOOTER = "-mt-1 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:-mt-3 sm:px-7 sm:pb-3";
const CORNER_WHEN_WIDE = "min-[88rem]:absolute min-[88rem]:bottom-0 min-[88rem]:left-0";
const CORNER_BESIDE_CARD = "landscape:absolute landscape:bottom-0 landscape:left-0";

/** Textos y controles sobre la escena. Deja pasar los toques al 3D. */
export function Overlay({ title, subtitle, back, extra, footer, layout = "panel", children }: OverlayProps) {
  return (
    <main className="interfaz velo pointer-events-none relative z-10 flex select-none h-dvh flex-col justify-between">
      <header className="sobre-escena px-4 pt-3 pr-18 landscape:pr-48 sm:px-7 sm:pt-5">
        <h1 className={back || layout === "card" ? "text-2xl sm:text-3xl" : "text-[min(10.2vw,max(2.75rem,7vw),5rem)] leading-none"}>
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-lg">{subtitle}</p>}
        {back && <BackLink {...back} />}
        {extra}
      </header>
      <div>
        <div className={LAYOUTS[layout]}>{children}</div>
        {footer && <div className={`${FOOTER} ${layout === "card" ? CORNER_BESIDE_CARD : CORNER_WHEN_WIDE}`}>{footer}</div>}
      </div>
    </main>
  );
}
