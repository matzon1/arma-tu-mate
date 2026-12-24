import type { YerbaShape } from "@/domain/session";

/** Una elección en palabras, con el mate ya puesto como va en una oración. */
export interface RecipeParts {
  yerba: string;
  mate: string;
  temperature: number;
  shape: YerbaShape;
  ml: number;
}

const shapes: Record<YerbaShape, string> = { montanita: "con montañita", plana: "sin montañita" };

export const recipe = {
  /** "Baldo en mate argentino tradicional, a 70 °C, con montañita, 40 ml por cebada". El número no se separa de su unidad. */
  cebado: ({ yerba, mate, temperature, shape, ml }: RecipeParts) =>
    `${yerba} en ${mate}, a ${temperature}\u00a0°C, ${shapes[shape]}, ${ml}\u00a0ml por cebada`,
  terere: (name: string, ml: number) => `${name}, ${ml}\u00a0ml por cebada`,
};

export const share = {
  ask: "¿Se lo convidás a un amigo?",
  link: "Copiar enlace",
  linkPhone: "Mandar enlace",
  /** Lo que acompaña al enlace en el celular. */
  message: "Te convido un mate",
  open: "Compartir",
  copied: "Enlace copiado. Tu amigo va a ver este mate, tal cual.",
  byHand: "Copiá este enlace y mandáselo.",
};

export const invitation = {
  title: "Te convidan un mate",
  card: "El mate de tu amigo",
  mate: "Mate",
  juice: "Jugo",
  cold: "Bien frío",
  yerba: "Yerba",
  water: "Agua",
  shape: "Yerba armada",
  shapes: { montanita: "Con montañita", plana: "Sin montañita" } satisfies Record<YerbaShape, string>,
  serving: "Cada cebada",
  accept: "Probar lo mismo",
  another: "Armar otro",
  brokenTitle: "Ese enlace no está completo",
  brokenText: "Pedile a tu amigo que te lo mande de nuevo.",
  brokenAction: "Armar un mate",
};
