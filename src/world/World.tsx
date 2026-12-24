"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, SMAA, wrapEffect } from "@react-three/postprocessing";
import { Suspense, useEffect, useState } from "react";
import { CustomToneMapping, NoToneMapping } from "three";
import { MATES, YERBAS } from "@/domain/catalog";
import { useGame } from "@/game/store";
import { CameraRig } from "./camera/CameraRig";
import { Turntable } from "./camera/Turntable";
import { EXPOSURE, FilmEffect } from "./light/film";
import { Hint } from "./objects/Hint";
import { Jug } from "./objects/Jug";
import { Kettle } from "./objects/Kettle";
import { Mate } from "./objects/Mate";
import { Pastries } from "./objects/Pastries";
import { Pack, type PackId } from "./objects/Pack";
import { LiquidStream } from "./objects/Pouring";
import { Silhouette } from "./objects/Silhouette";
import { Spill } from "./objects/Spill";
import { Steam } from "./objects/Steam";
import { Thermos } from "./objects/Thermos";
import { YerbaFall } from "./yerba/YerbaFall";
import { DetailedContext } from "./quality";
import { Kitchen } from "./room/Kitchen";
import { Lighting } from "./room/Lighting";

const Film = wrapEffect(FilmEffect);
const PACKS = YERBAS.map(({ id }) => id).filter((id): id is PackId => id !== "terere-paraguayo");

/** La casa entera. Vive en el layout: al navegar solo se mueve la cámara. */
export default function World() {
  // Los teléfonos dibujan la misma escena, con la misma luz, sin posprocesado.
  const [detailed] = useState(() => matchMedia("(pointer: fine)").matches);
  return (
    <Canvas
      dpr={detailed ? [1, 2] : [1, 1.75]}
      camera={{ fov: 32, near: 0.05, far: 20 }}
      gl={{
        antialias: !detailed,
        powerPreference: "high-performance",
        toneMapping: detailed ? NoToneMapping : CustomToneMapping,
        toneMappingExposure: EXPOSURE,
      }}
      aria-hidden
    >
      <Clockwork />
      <CameraRig />
      <DetailedContext value={detailed}>
        <Suspense fallback={null}>
          <Lighting />
          <Kitchen />
          {MATES.map(({ id }) => (
            <Mate key={id} id={id} />
          ))}
          {PACKS.map((id) => (
            <Pack key={id} id={id} />
          ))}
          <Kettle />
          <Thermos />
          <Jug />
          <Pastries />
          <LiquidStream />
          <YerbaFall />
          <Spill />
          <Steam />
          <Hint />
          <Turntable />
          <Ready />
          {detailed && <Silhouette />}
          {detailed && (
            <EffectComposer multisampling={4}>
              <Bloom intensity={0.22} luminanceThreshold={1.1} luminanceSmoothing={0.5} mipmapBlur />
              <Film />
              <SMAA />
            </EffectComposer>
          )}
        </Suspense>
      </DetailedContext>
    </Canvas>
  );
}

/** Hace avanzar el tiempo del juego con los cuadros de la escena. */
function Clockwork() {
  useFrame((_, delta) => useGame.getState().advance(Math.min(delta, 0.1)));
  return null;
}

function Ready() {
  useEffect(() => {
    useGame.setState({ isReady: true });
    // Al cambiar de idioma la escena se arma de nuevo, y la tapa la espera otra vez.
    return () => useGame.setState({ isReady: false });
  }, []);
  return null;
}
