import type * as es from "../es/screens";

export const site: typeof es.site = {
  name: "Make your mate",
  description:
    "Choose your mate and your yerba, heat the water, shape the montañita and pour yourself a few mates in a home kitchen.",
  loading: "Opening the kitchen",
  no3d: "The 3D kitchen couldn’t open. Turn on hardware acceleration in your browser and reload the page.",
  close: "Close",
  newTab: "(opens in a new tab)",
  madeBy: "Made by",
};

export const audio: typeof es.audio = {
  sound: "Sound",
  soundOff: "Mute everything",
  soundOn: "Turn sound on",
  music: "Music",
  musicOff: "Turn music off",
  musicOn: "Turn music on",
};

export const notFound: typeof es.notFound = {
  title: "That mate doesn’t exist",
  subtitle: "This address doesn’t match any mate or yerba.",
  action: "Choose a mate",
};

export const home: typeof es.home = {
  subtitle: "Tap one to see it up close.",
  list: "Mates",
};

export const mate: typeof es.mate = {
  back: "See all three mates",
  all: (count) => `The ${count} mates`,
  other: (name) => `See the next one: ${name}`,
  turnWhat: "What to turn",
  mate: "Mate",
  glass: "Glass",
  bombilla: "Bombilla",
  dragMate: "Drag it to turn it.",
  dragBombilla: "Drag it to turn it.",
  turnLeft: "Turn left",
  turnRight: "Turn right",
  whichYerba: "Which yerba would you like?",
  toJug: "Go to the jug and pour",
};

export const yerba: typeof es.yerba = {
  title: "Choose your yerba",
  back: "Change the mate",
  byCountry: "Yerbas by country",
  country: "Country",
  pourTerere: "Pour tereré",
  others: "See the other yerbas",
  card: (name) => `About ${name}`,
  details: "History, taste, type and temperature",
  taste: "Taste",
  type: "Type",
  water: "Water",
  range: (from, to) => `${from}–${to} °C (${toFahrenheit(from)}–${toFahrenheit(to)} °F)`,
  cold: "Ice cold",
  prepare: (name) => `Make it with ${name}`,
};

function toFahrenheit(celsius: number) {
  return Math.round((celsius * 9) / 5 + 32);
}

export const table: typeof es.table = {
  yerbaInMate: (yerba, mate) => `${yerba} in ${mate}`,
  backToGlass: "See the glass and the bombilla",
  changeYerba: "Change the yerba",
  titles: {
    calentar: "How hot do you want the water?",
    termo: "Pour the water into the thermos",
    yerba: "Fill the mate with yerba",
    forma: "With or without a montañita?",
    cebar: "Pour and drink",
  },
  failed: "You blew it!",
  failures: {
    lavado: {
      cebado: "Too much water: the mate overflowed and the yerba got washed out.",
      terere: "Too much juice: the glass overflowed and the yerba got washed out.",
    },
    derrame: {
      cebado: "You spilled water all over the table. It’s meant to go inside the mate.",
      terere: "You spilled juice all over the table. It’s meant to go inside the glass.",
    },
  },
  retry: "Try again",
  heating: "Heating the water",
  overflowing: "Stop, it’s overflowing!",
  closing: "Closing the thermos",
  shaping: "Shaping the montañita",
  placingStraw: "Setting the bombilla in place",
  stop: "Stop",

  temperature: "Water temperature",
  heat: {
    70: "Mild, lasts longer",
    80: "Fuller-bodied",
    90: "Strong, washes out sooner",
  },
  likeFriend: "How your friend drinks it",
  idealFor: (yerba) => `Ideal for ${yerba}`,
  until: (degrees) => `Up to ${degrees} °C`,
  turnOnKettle: "Turn on the kettle",
  thermos: "Thermos",
  screwing: "Screwing the lid on",
  fillThermos: "Fill the thermos",
  waterReady: (degrees) => `Your water is waiting in the thermos, at ${degrees} °C.`,
  yerba: "Yerba",
  addYerba: "Add yerba",
  done: "Done",
  shape: "Shape of the yerba",
  shapes: {
    montanita: { label: "With montañita", hint: "A little hill stays dry, so it lasts longer" },
    plana: { label: "Without it", hint: "Flat, and stronger at first" },
  },
  startPouring: "Start pouring",

  pour: "Pour",
  drink: "Drink",
  vessels: {
    cebado: {
      label: "In the mate",
      fact: "In the thermos",
      amount: "How much water",
      over: "You’re pouring onto the table! Move the thermos back over the mate.",
      tooMuch: ["is too much", "for this mate: choose less."],
      hold: ["Or grab the thermos and lower it:", "the lower it goes, the more water. Let go to stop."],
      caution: [
        "Don’t overfill it:",
        "past the mark the yerba washes out, and if it overflows or you move the thermos, it all goes on the table.",
      ],
      empty: "The thermos is empty.",
      refill: "Heat more water",
    },
    terere: {
      label: "In the glass",
      fact: "In the jug",
      amount: "How much juice",
      over: "You’re pouring onto the table! Move the jug back over the glass.",
      tooMuch: ["is too much", "for this glass: choose less."],
      hold: ["Or grab the jug and lower it:", "the lower it goes, the more juice. Let go to stop."],
      caution: [
        "Don’t overfill it:",
        "past the mark the yerba washes out, and if it overflows or you move the jug, it all goes on the table.",
      ],
      empty: "The juice is finished.",
      refill: "Refill the jug",
    },
  },
  amountOf: (ml, total) => `${ml} of ${total} ml`,
  amountOfSpoken: (ml, total) => `${ml} of ${total} milliliters`,
  tooFull: (ml) => `${ml} milliliters: too much`,
  spoken: (ml) => `${ml} milliliters`,
  spilled: "Spilled",
  drunk: "Finished",
  washed: "The yerba is washed out.",
  newYerba: "Use fresh yerba",
  fillToHere: "Fill up to here",
  overflows: "Overflows",

  advice: {
    past: "Too much: the yerba is washing out. Drink before it overflows.",
    almost: "It’s almost full: let go.",
    ideal: ["A perfect pour: look at that froth.", "Tap Drink."],
    tapPour: (ml) => ["Tap Pour", `to serve ${ml} ml.`],
    served: "It’s ready: tap Drink.",
    betterAt: (degrees) => `Water at ${degrees} °C makes more froth.`,
    anotherIsTooMuch: (ml) => `Another ${ml} ml would be too much.`,
  },

  hints: {
    turnOnKettle: "Tap the kettle to turn it on",
    fillThermos: "Tap the kettle to fill the thermos",
    pack: "Tap the pack",
    jug: "Grab the jug",
    thermos: "Grab the thermos",
  },
};
