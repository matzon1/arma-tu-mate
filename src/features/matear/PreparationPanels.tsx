"use client";

import { Button, ChoiceGroup, Meter } from "@/components/ui";
import { findYerba } from "@/domain/catalog";
import {
  canFinishShape,
  canFinishYerba,
  canTurnOnKettle,
  reservoirRatio,
  TEMPERATURES,
  type YerbaShape,
} from "@/domain/session";
import { bestKettle } from "@/game/froth";
import { useGame } from "@/game/store";
import { isStrawIn } from "@/game/straw";
import { useTexts } from "@/i18n/client";
import { ActionButton } from "./ActionButton";

export function CalentarPanel() {
  const t = useTexts().table;
  const temperature = useGame((s) => s.session.temperature);
  const degrees = useGame((s) => Math.round(s.session.waterTemperature));
  const isHeating = useGame((s) => s.session.kettleStatus === "calentando");
  const canStart = useGame((s) => canTurnOnKettle(s.session));
  const yerba = useGame((s) => findYerba(s.yerbaId ?? ""));
  const best = useGame(bestKettle);
  const suggested = useGame((s) => s.preset?.temperature);
  const dispatch = useGame((s) => s.dispatch);

  if (isHeating && temperature !== null) {
    return (
      <div className="flex items-center gap-4">
        <span className="text-4xl leading-none font-bold tabular-nums">{degrees} °C</span>
        <Meter label={t.until(temperature)} value={(degrees - 20) / (temperature - 20)} />
      </div>
    );
  }
  const choices = TEMPERATURES.map((value) => ({
    value,
    label: `${value} °C`,
    hint:
      value === suggested
        ? t.likeFriend
        : value === best
          ? t.idealFor(yerba!.name)
          : t.heat[value],
  }));
  return (
    <div className="grid gap-3">
      <ChoiceGroup
        legend={t.temperature}
        choices={choices}
        value={temperature}
        onChange={(value) => dispatch({ type: "elegirTemperatura", temperature: value })}
      />
      <Button disabled={!canStart} onClick={() => dispatch({ type: "encenderPava" })}>
        {t.turnOnKettle}
      </Button>
    </div>
  );
}

export function TermoPanel() {
  const t = useTexts().table;
  const full = useGame((s) => reservoirRatio(s.session));
  const isClosing = useGame((s) => s.session.phase !== "termo");
  return (
    <div className="flex min-h-12 items-center gap-4">
      <Meter label={t.thermos} value={full} />
      {isClosing ? <p>{t.screwing}</p> : <ActionButton action="pasarAlTermo" label={t.fillThermos} />}
    </div>
  );
}

export function YerbaPanel() {
  const t = useTexts().table;
  const yerba = useGame((s) => s.session.yerba);
  const canFinish = useGame((s) => canFinishYerba(s.session));
  const dispatch = useGame((s) => s.dispatch);
  const temperature = useGame((s) => s.session.temperature);
  const isFull = yerba >= 1;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="w-full text-base leading-tight short:hidden">{t.waterReady(temperature)}</p>
      <Meter label={t.yerba} value={yerba} />
      <ActionButton
        action="echarYerba"
        label={t.addYerba}
        disabled={isFull}
        variant={canFinish ? "secondary" : "primary"}
      />
      <Button
        disabled={!canFinish}
        variant={canFinish ? "primary" : "secondary"}
        onClick={() => {
          useGame.getState().stop();
          dispatch({ type: "terminarYerba" });
        }}
      >
        {t.done}
      </Button>
    </div>
  );
}

const SHAPES: readonly YerbaShape[] = ["montanita", "plana"];

export function FormaPanel() {
  const t = useTexts().table;
  const shape = useGame((s) => s.session.shape);
  // Primero la bombilla termina de armarlo.
  const canFinish = useGame((s) => canFinishShape(s.session) && isStrawIn(s.straw));
  const dispatch = useGame((s) => s.dispatch);
  return (
    <div className="grid gap-3">
      <ChoiceGroup
        legend={t.shape}
        choices={SHAPES.map((value) => ({ value, ...t.shapes[value] }))}
        value={shape}
        onChange={(value) => dispatch({ type: "elegirForma", shape: value })}
      />
      <Button disabled={!canFinish} onClick={() => dispatch({ type: "terminarForma" })}>
        {t.startPouring}
      </Button>
    </div>
  );
}
