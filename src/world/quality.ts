"use client";

import { createContext, useContext } from "react";

/** `true` en computadoras: vidrio con refracción, reflejos en la mesa y posprocesado. */
export const DetailedContext = createContext(true);
export const useDetailed = () => useContext(DetailedContext);
