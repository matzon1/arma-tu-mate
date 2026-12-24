import type { YerbaShape } from "@/domain/session";
import type * as es from "../es/friends";

const shapes: Record<YerbaShape, string> = {
  montanita: "with a montañita",
  plana: "without a montañita",
};

export const recipe: typeof es.recipe = {
  cebado: ({ yerba, mate, temperature, shape, ml }) =>
    `${yerba} in ${mate}, at ${temperature}\u00a0°C, ${shapes[shape]}, ${ml}\u00a0ml per pour`,
  terere: (name, ml) => `${name}, ${ml}\u00a0ml per pour`,
};

export const share: typeof es.share = {
  ask: "Share it with a friend?",
  link: "Copy link",
  linkPhone: "Send link",
  message: "Here’s a mate for you",
  open: "Share",
  copied: "Link copied. Your friend will see this same mate.",
  byHand: "Copy this link and send it to them.",
};

export const invitation: typeof es.invitation = {
  title: "A friend is sharing a mate with you",
  card: "Your friend’s mate",
  mate: "Mate",
  juice: "Juice",
  cold: "Ice cold",
  yerba: "Yerba",
  water: "Water",
  shape: "Yerba shape",
  shapes: { montanita: "With montañita", plana: "Without montañita" },
  serving: "Each pour",
  accept: "Try the same one",
  another: "Make a different one",
  brokenTitle: "That link isn’t complete",
  brokenText: "Ask your friend to send it again.",
  brokenAction: "Make a mate",
};
