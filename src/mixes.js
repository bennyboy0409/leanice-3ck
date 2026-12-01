export const mixes = [
  {
    id: "lotus",
    name: "Lotus Caramel",
    short: "Keks & Karamell",
    accent: "#ffae68",
    rgb: "255, 139, 68",
    sceneLight: "#ffc08c",
    description: "Cremiges Eis mit karamellisiertem Keks und knusprigen Keksstückchen.",
  },
  {
    id: "cookies",
    name: "Cookies & Cream",
    short: "Kakao & Creme",
    accent: "#e5d1b7",
    rgb: "173, 155, 130",
    sceneLight: "#c6d2e2",
    description: "Die cremige Basis mit dunklen Kakao-Keksen und hellen Cremestückchen.",
  },
  {
    id: "smarties",
    name: "Smarties",
    short: "Bunte Schokolinsen",
    accent: "#cabbf5",
    rgb: "164, 111, 230",
    sceneLight: "#d1b6ff",
    description: "Cremiges Eis mit bunten Schokolinsen für einen knusprigen Biss.",
  },
  {
    id: "berries",
    name: "Mixed Berries",
    short: "Gemischte Beeren",
    accent: "#f3a2bc",
    rgb: "227, 96, 153",
    sceneLight: "#ff8fb8",
    description: "Die cremige Basis mit gemischten Beeren. Fruchtig und leicht säuerlich.",
  },
  {
    id: "twix",
    name: "Twix",
    short: "Schokolade & Karamell",
    accent: "#f6cd87",
    rgb: "213, 141, 69",
    sceneLight: "#ffd08c",
    description: "Die cremige Basis mit Schokolade, Karamell und knusprigem Keks.",
  },
].map((mix) => ({
  allergens: null,
  image: `/art/studio/${mix.id}.webp`,
  thumbnail: `/art/studio/mini-${mix.id}.webp`,
  spin: `/art/studio/spin-${mix.id}.webp`,
  ...mix,
}));

export const instagram = {
  handle: "@leanice3ck",
  url: "https://www.instagram.com/leanice3ck/",
};

// Sobald der Verkauf fixiert ist, hier Datum, Uhrzeit, Ort und optional Preis eintragen.
export const nextSale = null;
