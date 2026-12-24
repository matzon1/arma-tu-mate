"use client";

import { useProgress } from "@react-three/drei";
import dynamic from "next/dynamic";
import { Component, useSyncExternalStore, type ReactNode } from "react";
import { useGame } from "@/game/store";
import { useSoundscape } from "@/game/useSoundscape";
import { useTexts } from "@/i18n/client";

const World = dynamic(() => import("./World"), { ssr: false });

/** Fondo fijo con la escena 3D, su pantalla de carga y su plan B. */
export function WorldStage() {
  useSoundscape();
  const hasWebGL = useHasWebGL();
  return (
    <div className="fixed inset-0">
      {hasWebGL ? (
        <WorldBoundary>
          <World />
          <Loading />
        </WorldBoundary>
      ) : (
        <No3D />
      )}
    </div>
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
  const { loading } = useTexts().site;
  const isReady = useGame((s) => s.isReady);
  const progress = useProgress((s) => s.progress);
  return (
    <div
      role="status"
      className={`absolute inset-0 grid place-items-center bg-noche transition-[opacity,visibility] duration-700 ${isReady ? "invisible opacity-0" : ""}`}
    >
      {!isReady && (
        <div className="w-56 text-center">
          <p className="mb-3 text-lg">{loading}</p>
          <div className="h-1 overflow-hidden rounded-full bg-crema/20">
            <div
              className="h-full origin-left bg-crema transition-transform duration-300"
              style={{ transform: `scaleX(${progress / 100})` }}
            />
          </div>
        </div>
      )}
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
    <div role="alert" className="grid h-full place-items-center bg-noche px-6 text-center">
      <p className="max-w-md text-xl">{no3d}</p>
    </div>
  );
}
