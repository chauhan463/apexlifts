// Foods Quick Log knows without AI. Values are typical figures per 100 g (or 100 ml),
// cooked unless the name says otherwise. Home cooking varies, so they're estimates.
//   units:  grams in one of each household measure
//   usual:  [amount, unit] when no amount is given; a bare number ("2 roti") counts `usual` units
//   staple: shown under Indian staples in the food guide
export const FOODS = [
  { name: "Paneer", words: ["paneer", "cottage cheese"], per100: [291, 18, 3, 23], usual: [100, "g"], units: { cube: 15, katori: 120 }, staple: true },
  { name: "Soya chunks (dry)", words: ["soya chunk", "soy chunk", "soya", "nutrela", "meal maker"], per100: [345, 52, 33, 0.5], usual: [50, "g"], units: { katori: 40 }, staple: true },
  { name: "Dal (cooked)", words: ["dal", "daal", "dhal", "lentil", "dal tadka", "dal fry", "moong dal", "toor dal", "arhar dal", "masoor dal", "chana dal", "urad dal"], per100: [94, 5.5, 13, 2.2], usual: [1, "katori"], units: { katori: 150 }, staple: true },
  { name: "Roti", words: ["roti", "rotis", "chapati", "chapatti", "phulka"], per100: [295, 9, 57, 3.5], usual: [1, "piece"], units: { piece: 40 }, staple: true },
  { name: "Rice (cooked)", words: ["rice", "chawal"], per100: [130, 2.7, 28, 0.3], usual: [1, "katori"], units: { katori: 150, plate: 250 }, staple: true },
  { name: "Curd", words: ["curd", "dahi", "yogurt", "yoghurt"], per100: [61, 3.3, 4.7, 3.3], usual: [1, "katori"], units: { katori: 150 }, staple: true },
  { name: "Whole eggs", words: ["whole egg", "boiled egg", "egg", "anda"], per100: [143, 12.6, 0.7, 9.5], usual: [1, "piece"], units: { piece: 50 }, staple: true },
  { name: "Chicken breast (cooked)", words: ["chicken breast", "chicken"], per100: [165, 31, 0, 3.6], usual: [100, "g"], units: { piece: 120, katori: 140 }, staple: true },
  { name: "Whey protein", words: ["whey protein", "whey", "protein powder", "protein shake"], per100: [417, 83, 10, 5], usual: [1, "scoop"], units: { scoop: 30 }, staple: true },
  { name: "Egg whites", words: ["egg white"], per100: [52, 11, 0.7, 0.2], usual: [1, "piece"], units: { piece: 33 } },
  { name: "Rajma or chole (cooked)", words: ["rajma", "chole", "chhole", "chana masala", "chana", "chickpea"], per100: [130, 7, 19, 3], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Milk", words: ["milk", "doodh"], per100: [62, 3.2, 4.8, 3.3], usual: [1, "glass"], units: { glass: 250 } },
  { name: "Oats (dry)", words: ["oat"], per100: [379, 13, 67, 6.5], usual: [40, "g"], units: { katori: 40 } },
  { name: "Banana", words: ["banana", "kela"], per100: [89, 1.1, 23, 0.3], usual: [1, "piece"], units: { piece: 118 } },
  { name: "Almonds", words: ["almond", "badam"], per100: [579, 21, 22, 50], usual: [10, "piece"], units: { piece: 1.2 } },
  { name: "Peanut butter", words: ["peanut butter"], per100: [588, 25, 20, 50], usual: [1, "tbsp"], units: { tbsp: 16, tsp: 5 } },
  { name: "Ghee", words: ["ghee"], per100: [895, 0, 0, 99.5], usual: [1, "tsp"], units: { tbsp: 14, tsp: 5 } },

  // Breakfast and snacks
  { name: "Idli", words: ["idli", "idly"], per100: [132, 4.3, 27, 0.6], usual: [2, "piece"], units: { piece: 40 } },
  { name: "Dosa", words: ["plain dosa", "dosa", "dosai"], per100: [183, 4.5, 30, 5], usual: [1, "piece"], units: { piece: 80 } },
  { name: "Masala dosa", words: ["masala dosa"], per100: [165, 3.7, 25, 5.5], usual: [1, "piece"], units: { piece: 180 } },
  { name: "Vada", words: ["medu vada", "vada", "vadai"], per100: [291, 9, 30, 15], usual: [1, "piece"], units: { piece: 45 } },
  { name: "Poha", words: ["poha"], per100: [145, 2.8, 24, 4.2], usual: [1, "plate"], units: { plate: 180, katori: 100 } },
  { name: "Upma", words: ["upma"], per100: [130, 3.2, 19, 4.6], usual: [1, "plate"], units: { plate: 200, katori: 130 } },
  { name: "Paratha", words: ["plain paratha", "paratha", "parantha"], per100: [320, 7, 46, 12], usual: [1, "piece"], units: { piece: 70 } },
  { name: "Aloo paratha", words: ["aloo paratha", "aloo parantha"], per100: [224, 5, 33, 8], usual: [1, "piece"], units: { piece: 120 } },
  { name: "Chilla", words: ["moong dal chilla", "moong chilla", "besan chilla", "chilla", "cheela"], per100: [164, 8.5, 20, 5.5], usual: [1, "piece"], units: { piece: 60 } },
  { name: "Dhokla", words: ["dhokla"], per100: [160, 6, 25, 4], usual: [2, "piece"], units: { piece: 40 } },
  { name: "Samosa", words: ["samosa"], per100: [290, 5, 33, 15.5], usual: [1, "piece"], units: { piece: 80 } },
  { name: "Pav bhaji", words: ["pav bhaji"], per100: [149, 4, 22, 5], usual: [1, "plate"], units: { plate: 350 } },
  { name: "Bread", words: ["brown bread", "white bread", "bread", "toast"], per100: [265, 9, 49, 3.2], usual: [1, "slice"], units: { slice: 28, piece: 28 } },
  { name: "Omelette (2 eggs)", words: ["omelette", "omelet"], per100: [174, 12, 1, 13.5], usual: [1, "piece"], units: { piece: 110 } },
  { name: "Maggi noodles", words: ["maggi"], per100: [432, 9, 63, 16], usual: [1, "packet"], units: { packet: 70, piece: 70 } },

  // Breads, rice and mains
  { name: "Naan", words: ["butter naan", "naan"], per100: [290, 9, 50, 6], usual: [1, "piece"], units: { piece: 90 } },
  { name: "Puri", words: ["puri", "poori"], per100: [360, 6.5, 43, 18], usual: [1, "piece"], units: { piece: 25 } },
  { name: "Chicken biryani", words: ["chicken biryani", "biryani", "biriyani"], per100: [164, 8.5, 19, 6], usual: [1, "plate"], units: { plate: 300, katori: 150 } },
  { name: "Veg biryani or pulao", words: ["veg biryani", "veg pulao", "pulao", "pulav"], per100: [145, 3, 23, 4.5], usual: [1, "plate"], units: { plate: 250, katori: 150 } },
  { name: "Fried rice", words: ["veg fried rice", "fried rice"], per100: [166, 4, 25, 5.5], usual: [1, "plate"], units: { plate: 250, katori: 150 } },
  { name: "Jeera rice", words: ["jeera rice"], per100: [147, 3, 27, 3], usual: [1, "katori"], units: { katori: 150, plate: 250 } },
  { name: "Brown rice (cooked)", words: ["brown rice"], per100: [123, 2.7, 25.6, 1], usual: [1, "katori"], units: { katori: 150, plate: 250 } },
  { name: "Curd rice", words: ["curd rice"], per100: [109, 3, 17, 3.2], usual: [1, "katori"], units: { katori: 150, plate: 250 } },
  { name: "Khichdi", words: ["khichdi", "khichri"], per100: [105, 3.7, 17, 2.5], usual: [1, "bowl"], units: { katori: 150, plate: 250 } },
  { name: "Dal makhani", words: ["dal makhani"], per100: [139, 6, 14, 6.5], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Sambar", words: ["sambar", "sambhar"], per100: [60, 2.8, 8.5, 1.7], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Vegetable sabzi", words: ["mixed veg", "aloo gobi", "aloo matar", "aloo sabzi", "aloo sabji", "bhindi sabzi", "bhindi", "sabzi", "sabji", "subzi"], per100: [92, 2.2, 9.5, 5], usual: [1, "katori"], units: { katori: 120 } },
  { name: "Palak paneer", words: ["palak paneer"], per100: [142, 7, 5, 10.5], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Paneer butter masala", words: ["paneer butter masala", "paneer makhani", "shahi paneer"], per100: [220, 8, 7.5, 17.5], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Paneer bhurji", words: ["paneer bhurji"], per100: [230, 13, 5, 17.5], usual: [1, "katori"], units: { katori: 120 } },
  { name: "Egg bhurji", words: ["egg bhurji", "anda bhurji", "bhurji", "scrambled egg"], per100: [181, 12, 3, 13.5], usual: [1, "katori"], units: { katori: 120 } },
  { name: "Egg curry", words: ["egg curry", "anda curry"], per100: [139, 9, 4, 9.7], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Chicken curry", words: ["chicken curry", "chicken masala"], per100: [140, 13, 4, 8], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Butter chicken", words: ["butter chicken", "chicken makhani"], per100: [166, 11, 5, 11.3], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Mutton curry", words: ["mutton curry", "mutton"], per100: [174, 14, 3.5, 11.5], usual: [1, "katori"], units: { katori: 150 } },
  { name: "Fish (cooked)", words: ["fish"], per100: [120, 22, 0, 3.5], usual: [100, "g"], units: { piece: 100 } },
  { name: "Tofu", words: ["tofu"], per100: [127, 13, 3, 7], usual: [100, "g"], units: { katori: 120, cube: 15 } },
  { name: "Boiled potato", words: ["potato", "potatoes", "aloo"], per100: [87, 1.9, 20, 0.1], usual: [1, "piece"], units: { piece: 130 } },
  { name: "Sprouts", words: ["moong sprout", "sprout"], per100: [32, 3, 5.9, 0.2], usual: [1, "katori"], units: { katori: 100 } },
  { name: "Salad", words: ["green salad", "salad", "cucumber"], per100: [20, 1, 4, 0.2], usual: [1, "katori"], units: { katori: 100 } },
  { name: "Greek yogurt", words: ["greek yogurt", "greek yoghurt", "hung curd"], per100: [97, 9, 4, 5], usual: [100, "g"], units: { katori: 150 } },

  // Drinks
  { name: "Chai with milk and sugar", words: ["masala chai", "milk tea", "chai", "tea"], per100: [44, 1.2, 6.5, 1.5], usual: [1, "cup"], units: { cup: 150, glass: 200 } },
  { name: "Coffee with milk and sugar", words: ["milk coffee", "coffee"], per100: [45, 1.3, 6.3, 1.6], usual: [1, "cup"], units: { cup: 150, glass: 200 } },
  { name: "Black coffee or tea", words: ["black coffee", "green tea", "black tea"], per100: [1, 0.1, 0.1, 0], usual: [1, "cup"], units: { cup: 200 } },
  { name: "Sweet lassi", words: ["sweet lassi", "lassi"], per100: [76, 2.5, 11, 2.4], usual: [1, "glass"], units: { glass: 250 } },
  { name: "Buttermilk", words: ["buttermilk", "chaas", "chaach"], per100: [20, 1.2, 2, 0.8], usual: [1, "glass"], units: { glass: 250 } },

  // Fruit, nuts and extras
  { name: "Apple", words: ["apple"], per100: [52, 0.3, 14, 0.2], usual: [1, "piece"], units: { piece: 180 } },
  { name: "Orange", words: ["orange"], per100: [47, 0.9, 12, 0.1], usual: [1, "piece"], units: { piece: 130 } },
  { name: "Mango", words: ["mango", "mangoes"], per100: [60, 0.8, 15, 0.4], usual: [1, "piece"], units: { piece: 200 } },
  { name: "Papaya", words: ["papaya"], per100: [43, 0.5, 11, 0.3], usual: [1, "katori"], units: { katori: 140 } },
  { name: "Dates", words: ["date", "khajur"], per100: [282, 2.5, 75, 0.4], usual: [2, "piece"], units: { piece: 8 } },
  { name: "Peanuts", words: ["peanut", "groundnut", "moongfali"], per100: [567, 26, 16, 49], usual: [30, "g"], units: { katori: 100 } },
  { name: "Roasted chana", words: ["roasted chana", "bhuna chana"], per100: [374, 22, 58, 6], usual: [30, "g"], units: { katori: 80 } },
  { name: "Cashews", words: ["cashew", "kaju"], per100: [553, 18, 30, 44], usual: [10, "piece"], units: { piece: 1.6 } },
  { name: "Cheese", words: ["cheese"], per100: [335, 20, 3, 27], usual: [1, "slice"], units: { slice: 20, piece: 20, cube: 25 } },
  { name: "Butter", words: ["butter", "makhan"], per100: [717, 0.9, 0.1, 81], usual: [1, "tsp"], units: { tbsp: 14, tsp: 5 } },
  { name: "Cooking oil", words: ["olive oil", "mustard oil", "oil"], per100: [884, 0, 0, 100], usual: [1, "tsp"], units: { tbsp: 14, tsp: 4.5 } },
  { name: "Coconut chutney", words: ["coconut chutney", "chutney"], per100: [175, 3, 7, 15], usual: [2, "tbsp"], units: { tbsp: 15 } },
  { name: "Sugar", words: ["sugar"], per100: [387, 0, 100, 0], usual: [1, "tsp"], units: { tbsp: 12, tsp: 4 } },
  { name: "Jaggery", words: ["jaggery", "gud"], per100: [383, 0.4, 98, 0.1], usual: [10, "g"], units: { tsp: 5 } },
  { name: "Gulab jamun", words: ["gulab jamun"], per100: [319, 5, 50, 11], usual: [1, "piece"], units: { piece: 45 } },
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
