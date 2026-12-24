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
  byMail: "By email",
  message: "Here’s a mate for you",
  open: "Share",
  title: "Share this mate with a friend",
  noSignUp: "Anyone with the link can try the same one. No sign-up needed.",
  name: "Your name (optional)",
  nameError: "Use only letters for your name, or leave it empty.",
  copied: "Link copied. Paste it anywhere.",
  byHand: "Copy this link and send it to them.",
  mailTitle: "Or send it by email",
  mailNeedsAccount: "You need to sign up to send emails, so nobody can use them for spam.",
  signUp: "Sign up",
  friendMail: "Your friend’s email",
  send: "Send email",
  sending: "Sending",
  sent: (email) => `Done, the invitation is on its way to ${email}.`,
  sentTest: (email) => `Test mode: the email to ${email} wasn’t sent. It was saved in the datos/correo folder.`,
  errors: {
    sesion: "You’ve been signed out. Sign in again to send it.",
    mail: "That email doesn’t look complete. Please check it.",
    receta: "This mate can’t be shared. Make it again.",
    apagado: "Emails aren’t available yet. Send them the link instead.",
    limite: "A lot of emails went out today. Send them the link another way.",
    envio: "We couldn’t send the email. Try again or send them the link.",
  },
};

export const invitation: typeof es.invitation = {
  title: (from) => (from ? `${from} is sharing a mate with you` : "Someone is sharing a mate with you"),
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

export const account: typeof es.account = {
  open: "Your account",
  signUp: "Sign up with your email",
  why: "Use it to email mates to your friends. You can share with a link without signing up.",
  looking: "Looking for your account",
  offline: "Can’t reach the site. Close this window and try again.",
  codeByMail: "We’ll email you a code to get in. If you already have an account, it works the same way.",
  name: "Your name",
  email: "Your email",
  askCode: "Send me the code",
  asking: "Sending the code",
  privacy: "We only keep your name and email. You can delete your account whenever you want.",
  codeSentTo: "Enter the six-digit code we sent to",
  testCode: "Test mode: no mail server is set up. Your code is",
  code: "Code",
  codeFormat: "Six digits",
  enter: "Sign in",
  otherEmail: "Use another email or ask for a new code",
  signedInAs: (name, email) => `You’re signed in as ${name}, with ${email}.`,
  howToShare: "After you finish a mate, tap “Share” to email it to a friend.",
  signOut: "Sign out",
  remove: "Delete my account",
  removeWarning: "This deletes your name and email, and it can’t be undone. Links you’ve already sent will keep working.",
  keep: "No, keep it",
  errors: {
    nombre: "Enter your name, using only letters.",
    mail: "That email doesn’t look complete. Please check it.",
    apagado: "Sign-up isn’t available on this site yet.",
    espera: "We just sent you a code. Wait a moment before asking for another.",
    limite: "You’ve asked for too many codes. Try again in an hour.",
    envio: "We couldn’t send the email. Try again in a minute.",
    codigo: "That code is wrong or has expired. Check it or ask for a new one.",
  },
};

export const letters: typeof es.letters = {
  hello: (name) => `Hi, ${name}.`,
  codeSubject: (code) => `${code} is your code for Make your mate`,
  codeIs: "Your code is:",
  codeNote: "It expires in 10 minutes. If you didn’t ask for it, you don’t need to do anything.",
  invitation: (from) => `${from} made a mate and wants you to try the same one:`,
  accept: "Try the same one",
  invitationNote: (from) => `If you don’t know ${from}, ignore this email: we don’t store your address.`,
};
