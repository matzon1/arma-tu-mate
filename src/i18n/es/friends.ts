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
  byMail: "Por mail",
  /** Lo que acompaña al enlace en el celular. */
  message: "Te convido un mate",
  open: "Compartir",
  title: "Convidale este mate a un amigo",
  noSignUp: "Quien abra el enlace puede probar lo mismo. No hace falta registrarse.",
  name: "Tu nombre (opcional)",
  nameError: "Escribí tu nombre solo con letras, o dejalo vacío.",
  copied: "Enlace copiado. Pegalo donde quieras.",
  byHand: "Copiá este enlace y mandáselo.",
  mailTitle: "O mandáselo por mail",
  mailNeedsAccount: "Para mandar mails hace falta registrarse, así nadie los usa para molestar.",
  signUp: "Registrarme",
  friendMail: "Mail de tu amigo",
  send: "Mandar por mail",
  sending: "Mandando",
  sent: (email: string) => `Listo, le llegó la invitación a ${email}.`,
  sentTest: (email: string) => `Modo de prueba: el mail para ${email} no salió, quedó en la carpeta datos/correo.`,
  errors: {
    sesion: "Se cerró tu sesión. Volvé a entrar para mandarlo.",
    mail: "Ese mail no parece completo. Revisalo.",
    receta: "Esa elección no se puede compartir. Armá el mate de nuevo.",
    apagado: "Los mails todavía no están habilitados. Mandale el enlace.",
    limite: "Ya salieron muchos mails hoy. Mandale el enlace por otro lado.",
    envio: "No pudimos mandar el mail. Probá de nuevo o mandale el enlace.",
  },
};

export const invitation = {
  title: (from: string | null) => (from ? `${from} te convida un mate` : "Te convidan un mate"),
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

export const account = {
  open: "Tu cuenta",
  signUp: "Registrate con tu mail",
  why: "Sirve para mandarles mates por mail a tus amigos. Con un enlace podés compartir sin registrarte.",
  looking: "Buscando tu cuenta",
  offline: "No hay conexión con el sitio. Cerrá esta ventana y probá de nuevo.",
  codeByMail: "Te mandamos un código por mail para entrar. Si ya tenés cuenta, es lo mismo.",
  name: "Tu nombre",
  email: "Tu mail",
  askCode: "Mandame el código",
  asking: "Mandando el código",
  privacy: "Guardamos solo tu nombre y tu mail. Podés borrar la cuenta cuando quieras.",
  codeSentTo: "Escribí el código de seis números que mandamos a",
  testCode: "Modo de prueba: no hay un correo configurado. Tu código es",
  code: "Código",
  codeFormat: "Seis números",
  enter: "Entrar",
  otherEmail: "Usar otro mail o pedir otro código",
  signedInAs: (name: string, email: string) => `Entraste como ${name}, con ${email}.`,
  howToShare: "Después de tomar un mate, tocá “Compartir” para mandárselo a un amigo por mail.",
  signOut: "Cerrar sesión",
  remove: "Borrar mi cuenta",
  removeWarning: "Se borran tu nombre y tu mail, y no se puede deshacer. Los enlaces que ya mandaste siguen andando.",
  keep: "No, dejarla",
  errors: {
    nombre: "Escribí tu nombre, solo con letras.",
    mail: "Ese mail no parece completo. Revisalo.",
    apagado: "El registro todavía no está habilitado en este sitio.",
    espera: "Recién te mandamos un código. Esperá un ratito antes de pedir otro.",
    limite: "Pediste muchos códigos. Probá de nuevo en una hora.",
    envio: "No pudimos mandar el mail. Probá de nuevo en un minuto.",
    codigo: "Ese código no es, o ya venció. Revisalo o pedí otro.",
  },
};

export const letters = {
  hello: (name: string) => `Hola, ${name}.`,
  codeSubject: (code: string) => `${code} es tu código para Armá tu mate`,
  codeIs: "Tu código es:",
  codeNote: "Vence en 10 minutos. Si no lo pediste, no hace falta que hagas nada.",
  invitation: (from: string) => `${from} armó un mate y quiere que pruebes el mismo:`,
  accept: "Probar lo mismo",
  invitationNote: (from: string) => `Si no conocés a ${from}, ignorá este mail: no guardamos tu dirección.`,
};
