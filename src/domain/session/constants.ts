import type { Preparation } from "@/domain/catalog";
import type { Temperature } from "./types";

export const AMBIENT_TEMPERATURE = 20;

/** Ritmos por segundo. */
export const HEATING_RATE = 9;
export const TRANSFER_RATE = 0.3;
export const YERBA_RATE = 0.4;

/** Yerba mínima para poder armar el mate. */
export const MIN_YERBA = 0.6;

/** Lo que entra en cada cebada, en mililitros: la yerba ocupa el resto. */
export const VESSEL_ML: Record<Preparation, number> = {
  cebado: 50,
  terere: 100,
};

/** Hasta acá entra sin tapar la yerba; de 1 para arriba, ya se está pasando de agua. */
export const BRIM = 1.6;
/** La cebada ideal: el agua llega al pie de la montañita sin taparla. */
export const IDEAL_LIQUID = { from: 0.68, to: 1.02 };
/** Lo que se perdona una vez que desborda, en mates llenos. */
export const OVERFLOW_LIMIT = 0.25;
/** Lo que se puede derramar en la mesa antes de fallar, en mates llenos. */
export const SPILL_LIMIT = 1.6;
/** Desgaste de la yerba por cada mate de agua de más. */
export const FLOOD_WEAR = 0.4;

/** Mates que rinde un termo o una jarra de un litro. */
export const RESERVOIR_CAPACITY: Record<Preparation, number> = {
  cebado: 20,
  terere: 10,
};

/** Mates que aguanta la yerba antes de lavarse: más calor, menos aguante. */
export const YERBA_LIFE: Record<Temperature, number> = { 70: 20, 80: 16, 90: 12 };
export const TERERE_LIFE = 12;

/** Sin montañita se moja toda la yerba junta y se lava antes. */
export const FLAT_LIFE_FACTOR = 0.7;
