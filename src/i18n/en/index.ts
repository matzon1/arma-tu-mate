import * as catalog from "./catalog";
import * as friends from "./friends";
import * as screens from "./screens";
import type { Texts } from "../es";

export const en: Texts = { ...catalog, ...screens, ...friends };
