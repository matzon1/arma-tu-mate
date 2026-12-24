import * as catalog from "./catalog";
import * as friends from "./friends";
import * as screens from "./screens";

export const es = { ...catalog, ...screens, ...friends };
export type Texts = typeof es;
