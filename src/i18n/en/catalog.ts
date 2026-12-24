import type { CebadoCountryId, CountryId, MateId, YerbaId } from "@/domain/catalog";
import type { MateTexts, YerbaTexts } from "../es/catalog";

export const countries: Record<CountryId, string> = {
  argentina: "Argentina",
  uruguay: "Uruguay",
  paraguay: "Paraguay",
};

export const mates: Record<MateId, MateTexts> = {
  argentino: {
    name: "Traditional Argentine mate",
    inline: "a traditional Argentine mate",
    short: "Argentine",
    description: "Metal, with a narrow waist and an open mouth.",
    bombilla: "Nickel silver, with bronze rings and a round filter.",
  },
  camionero: {
    name: "Uruguayan camionero mate",
    inline: "a Uruguayan camionero mate",
    short: "Camionero",
    description: "Wrapped in leather, with an extra-wide mouth.",
    bombilla: "Camionero style: steel, with a spoon-shaped filter.",
  },
  terere: {
    name: "Paraguayan tereré",
    inline: "a Paraguayan tereré",
    short: "Tereré",
    description: "In a glass, with ice, mint and orange.",
    bombilla: "Steel, wide and straight, with a flat filter.",
  },
};

export const yerbaKinds: Record<CebadoCountryId, { name: string; look: string }> = {
  argentina: { name: "Argentine yerba", look: "Coarse leaf, with stems" },
  uruguay: { name: "Uruguayan yerba", look: "Finely ground, almost no stems" },
};

const MILD = "Mild yerbas are better with cooler water.";
const INYM = "This is the range Argentina’s National Yerba Mate Institute recommends.";
const FINE = "A fine grind needs cooler water than a coarse one.";

export const yerbas: Record<YerbaId, YerbaTexts> = {
  playadito: {
    history:
      "Made by the Colonia Liebig cooperative in Corrientes, founded in 1926 by immigrant families. It takes its name from a nearby spot, and today it is one of Argentina’s best-selling yerbas.",
    taste: "Mild and balanced.",
    type: "With stems and little dust.",
    water: MILD,
  },
  taragui: {
    history:
      "The flagship brand of Las Marías, in Corrientes. The Navajas family planted their first yerba fields in 1924 and began packing at the source years later. Taragüi means “Corrientes” in Guaraní.",
    taste: "Strong and traditional.",
    type: "With stems, the classic Argentine cut.",
    water: "Strong yerbas hold up better in hotter water.",
  },
  andresito: {
    history:
      "Born in Andresito, Misiones, out of a growers’ cooperative. For years they sold their yerba to other brands, until they launched their own in 1996.",
    taste: "Balanced, medium strength.",
    type: "With stems, traditional.",
    water: INYM,
  },
  cbse: {
    history:
      "Created by the Orquera family in San Francisco, Córdoba, in 1978, by mixing yerba and herbs at home. It was Argentina’s first herbal yerba blend, and Hierbas Serranas was its first product.",
    taste: "Fresh and herbal: peperina, mint and poleo.",
    type: "A blend: yerba with stems, plus herbs.",
    water: "Less heat keeps the flavor of the herbs.",
  },
  "la-merced": {
    history:
      "The premium line from Las Marías. Its varieties are set apart by where they are grown or how they are made: this one, de Campo, comes from fields in Corrientes.",
    taste: "Mild, with a character of its own.",
    type: "With stems, from a selected area.",
    water: INYM,
  },
  union: {
    history:
      "Made by Las Marías in Corrientes, the same house as Taragüi. It came out in 1982 as the first yerba designed to be mild, and its motto is “que haya unión”: let there be unity.",
    taste: "Mild, less bitter than Taragüi.",
    type: "With stems.",
    water: MILD,
  },
  mananita: {
    history:
      "Also from Las Marías, in Corrientes. It is blended from mild batches so that it is easy to drink from the very first mate, which is why it is recommended for beginners.",
    taste: "Light from the first pour.",
    type: "With stems and low in dust.",
    water: MILD,
  },
  baldo: {
    history:
      "Founded in 1920 in southern Brazil by the Baldo brothers, sons of Italian immigrants. It is still in the family, and it became famous across the border, in Uruguay.",
    taste: "Strong and long-lasting, with plenty of froth.",
    type: "Fine grind: 90% leaf and 10% stems.",
    water: FINE,
  },
  canarias: {
    history:
      "The González brothers opened their store in Pando in 1951, and a decade later they were importing yerba from Brazil. The name honors their father, who came from the Canary Islands. It is Uruguay’s most popular yerba.",
    taste: "Stronger than the Argentine ones.",
    type: "Fine grind, almost no stems.",
    water: FINE,
  },
  "terere-paraguayo": {
    history:
      "Paraguay’s own drink, with Guaraní roots. It is shared in a circle, and since 2020 it has been on UNESCO’s list of Intangible Cultural Heritage. Made with juice instead of water, it is called tereré ruso, or Russian tereré.",
    taste: "Fresh: the bitterness of yerba with orange and mint.",
    type: "Yerba with stems, in a glass, over ice.",
    water: "It is poured with ice-cold juice, never with hot water.",
  },
};
