import type { Lang } from "./lang";
import { en } from "./en";
import { es, type Texts } from "./es";

export * from "./lang";
export type { Texts };

export const TEXTS: Record<Lang, Texts> = { es, en };
