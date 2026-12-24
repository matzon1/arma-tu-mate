"use client";

import { useProgress } from "@react-three/drei";
import dynamic from "next/dynamic";
import { Component, useSyncExternalStore, type ReactNode } from "react";
import { useGame } from "@/game/store";
import { useSoundscape } from "@/game/useSoundscape";
import { useTexts } from "@/i18n/client";

const World = dynamic(() => import("./World"), { ssr: false });

/** Fondo fijo con la escena 3D y su plan B. La pantalla de carga tapa todo hasta que la cocina está lista. */
export function WorldStage() {
  useSoundscape();
  const hasWebGL = useHasWebGL();
  if (!hasWebGL) return <No3D />;
  return (
    <WorldBoundary>
      <div className="fixed inset-0">
        <World />
      </div>
      <Loading />
    </WorldBoundary>
  );
}

let support: boolean | null = null;
function detectWebGL() {
  support ??= document.createElement("canvas").getContext("webgl2") !== null;
  return support;
}
const useHasWebGL = () =>
  useSyncExternalStore(
    () => () => {},
    detectWebGL,
    () => true,
  );

function Loading() {
  const { name, loading } = useTexts().site;
  const isReady = useGame((s) => s.isReady);
  const progress = useProgress((s) => s.progress);
  return (
    <div
      role="status"
      data-cargando={isReady ? undefined : ""}
      className={`fixed inset-0 z-40 grid place-items-center bg-noche px-4 text-center transition-[opacity,visibility] duration-700 ${isReady ? "invisible opacity-0" : ""}`}
    >
      <div>
        <p className="titulo text-[min(10.2vw,max(2.75rem,7vw),5rem)] leading-none">{name}</p>
        <p className="mt-6 text-lg">{loading}</p>
        <div className="mx-auto mt-3 h-1 w-56 overflow-hidden rounded-full bg-crema/20">
          <div
            className="h-full origin-left bg-crema transition-transform duration-300"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>
    </div>
  );
}

class WorldBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <No3D /> : this.props.children;
  }
}

function No3D() {
  const { no3d } = useTexts().site;
  return (
    <div role="alert" className="fixed inset-0 grid place-items-center bg-noche px-6 text-center">
      <p className="max-w-md text-xl">{no3d}</p>
    </div>
  );
}
