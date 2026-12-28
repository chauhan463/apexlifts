// Foods Quick Log knows without AI. Values are typical figures per 100 g (or 100 ml),
// cooked unless the name says otherwise. Home cooking varies, so they're estimates.
//   units:  grams in one of each household measure
//   usual:  [amount, unit] when no amount is given; a bare number ("2 roti") counts `usual` units
//   staple: shown under Indian staples in the food guide
export const FOODS = [
  { name: "Paneer", words: ["paneer", "cottage cheese"], per100: [291, 18, 3, 23], usual: [100, "g"], units: { cube: 15, katori: 120 }, staple: true },
  { name: "Soya chunks (dry)", words: ["soya chunk", "soy chunk", "soya", "nutrela", "meal maker"], per100: [345, 52, 33, 0.5], usual: [50, "g"], units: { katori: 40 }, staple: true },
  { name: "Dal (cooked)", words: ["dal", "daal", "dhal", "lentil", "sambar"], per100: [94, 5.5, 13, 2.2], usual: [1, "katori"], units: { katori: 150 }, staple: true },
  { name: "Roti", words: ["roti", "rotis", "chapati", "chapatti", "phulka"], per100: [295, 9, 57, 3.5], usual: [1, "piece"], units: { piece: 40 }, staple: true },
  { name: "Rice (cooked)", words: ["rice", "chawal"], per100: [130, 2.7, 28, 0.3], usual: [1, "katori"], units: { katori: 150, plate: 250 }, staple: true },
  { name: "Curd", words: ["curd", "dahi", "yogurt", "yoghurt"], per100: [61, 3.3, 4.7, 3.3], usual: [1, "katori"], units: { katori: 150 }, staple: true },
  { name: "Whole eggs", words: ["whole egg", "boiled egg", "egg", "anda"], per100: [143, 12.6, 0.7, 9.5], usual: [1, "piece"], units: { piece: 50 }, staple: true },
  { name: "Chicken breast (cooked)", words: ["chicken breast", "chicken"], per100: [165, 31, 0, 3.6], usual: [100, "g"], units: { piece: 120, katori: 140 }, staple: true },
  { name: "Whey protein", words: ["whey protein", "whey", "protein powder", "protein shake"], per100: [417, 83, 10, 5], usual: [1, "scoop"], units: { scoop: 30 }, staple: true },
  { name: "Egg whites", words: ["egg white"], per100: [52, 11, 0.7, 0.2], usual: [1, "piece"], units: { piece: 33 } },
  { name: "Rajma or chole (cooked)", words: ["rajma", "chole", "chana", "chickpea"], per100: [130, 7, 19, 3], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Milk", words: ["milk", "doodh"], per100: [62, 3.2, 4.8, 3.3], usual: [1, "glass"], units: { glass: 250 } },
  { name: "Oats (dry)", words: ["oat"], per100: [379, 13, 67, 6.5], usual: [40, "g"], units: { katori: 40 } },
  { name: "Banana", words: ["banana", "kela"], per100: [89, 1.1, 23, 0.3], usual: [1, "piece"], units: { piece: 118 } },
  { name: "Almonds", words: ["almond", "badam"], per100: [579, 21, 22, 50], usual: [10, "piece"], units: { piece: 1.2 } },
  { name: "Peanut butter", words: ["peanut butter"], per100: [588, 25, 20, 50], usual: [1, "tbsp"], units: { tbsp: 16, tsp: 5 } },
  { name: "Ghee", words: ["ghee"], per100: [895, 0, 0, 99.5], usual: [1, "tsp"], units: { tbsp: 14, tsp: 5 } },
];

const COMMON_UNITS = { g: 1, ml: 1, kg: 1000, l: 1000, cup: 200, bowl: 200, glass: 250, plate: 250, katori: 150, tbsp: 15, tsp: 5 };

export const gramsIn = (food, unit) => food.units[unit] ?? COMMON_UNITS[unit] ?? null;

const round1 = (n) => Math.round(n * 10) / 10;

// { kcal, protein, carbs, fat } for a weight in grams.
export function macrosFor(food, grams) {
  const [kcal, protein, carbs, fat] = food.per100.map((n) => (n * grams) / 100);
  return { kcal: Math.round(kcal), protein: round1(protein), carbs: round1(carbs), fat: round1(fat) };
}

// "3 pieces", "200 g", "1 katori"
export const amountText = (qty, unit) => `${qty} ${unit === "piece" && qty !== 1 ? "pieces" : unit}`.trim();
