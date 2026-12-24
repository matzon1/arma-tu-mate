import { create } from "zustand";
import type { Recipe } from "@/domain/recipe";

/** Qué muestra la ventana: la cuenta sola, o una elección para compartir. */
export type DialogView = { kind: "cuenta" } | { kind: "compartir"; recipe: Recipe; byMail?: boolean };

interface DialogState {
  view: DialogView | null;
  open: (view: DialogView) => void;
  close: () => void;
}

export const useDialog = create<DialogState>()((set) => ({
  view: null,
  open: (view) => set({ view }),
  close: () => set({ view: null }),
}));
