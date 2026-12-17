export const wardrobeCategories = {
  outerwear: [
    "coat",
    "jacket",
    "blazer",
    "vest",
    "cape",
    "heavy layer",
    "weatherproof outerwear",
  ],
  tops: [
    "t-shirt",
    "tank top",
    "shirt",
    "blouse",
    "sweater",
    "cardigan",
    "hoodie",
    "sweatshirt",
    "polo",
  ],
  bottoms: [
    "trouser",
    "jean",
    "short",
    "skirt",
    "legging",
    "weatherproof bottom",
  ],
  dresses_and_sets: [
    "dress",
    "jumpsuit",
    "romper",
    "matching set",
  ],
  footwear: [
    "boot",
    "sneaker",
    "flat",
    "heel",
    "sandal",
    "loafer",
    "slipper",
  ],
  cold_weather_accessories: [
    "scarf",
    "glove",
    "mitten",
    "hat",
    "ear warmer",
    "neck warmer",
  ],
  accessories: [
    "bag",
    "belt",
    "jewelry",
    "hat",
    "sunglass",
    "hair accessory",
  ],
  activewear: [
    "sports top",
    "sports bottom",
    "sports bra",
    "tracksuit",
    "performance layer",
  ],
  sleep_and_loungewear: [
    "pajama set",
    "robe",
    "loungewear",
    "nightdress",
  ],
  swimwear: [
    "bikini",
    "one-piece swimsuit",
    "swim trunk",
    "cover-up",
  ],
  other: [
    "formalwear",
    "costume",
    "workwear",
    "maternity",
    "other",
  ],
} as const;

export type WardrobeCategory = keyof typeof wardrobeCategories;

export const wardrobeCategoryLabels: Record<WardrobeCategory, string> = {
  outerwear: "outerwear",
  tops: "tops",
  bottoms: "bottoms",
  dresses_and_sets: "dresses & sets",
  footwear: "footwear",
  cold_weather_accessories: "cold-weather accessories",
  accessories: "accessories",
  activewear: "activewear",
  sleep_and_loungewear: "sleep & loungewear",
  swimwear: "swimwear",
  other: "other",
};

export function singularizeGarmentType(value: string) {
  const normalized = value.trim().toLowerCase();
  const irregularTypes: Record<string, string> = {
    hoodies: "hoodie",
    onesies: "onesie",
    pajamas: "pajama set",
    scarves: "scarf",
  };

  if (irregularTypes[normalized]) return irregularTypes[normalized];
  if (normalized.endsWith("ies")) return `${normalized.slice(0, -3)}y`;
  if (/(ches|shes|xes|zes|sses)$/.test(normalized)) return normalized.slice(0, -2);
  if (normalized.endsWith("s") && !normalized.endsWith("ss")) return normalized.slice(0, -1);
  return normalized;
}
