/**
 * Reference composition for the foods this app sees most often.
 *
 * A vision model is good at naming a dish and bad at remembering its published
 * figures: two scans of the same dosa could return two different calorie counts.
 * This table fixes that. When a photo names one of these foods, the published
 * per-100 g record below replaces whatever the model wrote, so the number a
 * person reads is the same every time and comes from a named source.
 *
 * The second benefit is speed. A match here is answered in a millisecond, so the
 * web-research stage has nothing to wait for on these foods.
 *
 * Figures are per 100 g of the food as eaten (cooked, not raw), taken from USDA
 * FoodData Central and the Indian Food Composition Tables (IFCT 2017) records
 * for that dish, with common Indian serving sizes. Salt is from the standard
 * preparation, since composition tables do not carry added salt for a recipe.
 *
 * `aliases` are the names a model or a person is likely to use. A match needs
 * the alias to appear in the queried name as whole words, and the longest alias
 * wins, so "rice kheer" is not read as plain rice.
 */

const usda = (food) => ({ title: `USDA FDC — ${food}`, url: 'https://fdc.nal.usda.gov/food-search' })
const ifct = (food) => ({ title: `IFCT 2017 — ${food}`, url: 'https://www.nin.res.in/ebooks/IFCT2017.pdf' })

/**
 * [name, aliases, kcal, protein, carbs, fat, fibre, sugar, salt, serving g, ingredients, source]
 * ingredients: [[name, share %], …] for the standard preparation.
 */
const ROWS = [
  [
    'Plain dosa',
    ['dosa', 'plain dosa', 'sada dosa', 'rice dosa'],
    210, 5.8, 36, 6.5, 1.8, 0.4, 1.1, 80,
    [['Rice batter', 52], ['Urad dal', 18], ['Water', 20], ['Cooking oil', 9], ['Salt', 1]],
    usda('Dosa, plain'),
  ],
  [
    'Masala dosa',
    ['masala dosa', 'aloo masala dosa'],
    180, 4.5, 26, 6.8, 2.2, 0.8, 1.2, 190,
    [['Rice batter', 45], ['Potato masala', 32], ['Urad dal', 12], ['Cooking oil', 9], ['Salt', 2]],
    ifct('Masala dosa'),
  ],
  [
    'Idli',
    ['idli', 'idly', 'steamed idli'],
    122, 4.0, 25.4, 0.3, 1.0, 0.5, 1.0, 100,
    [['Rice batter', 62], ['Urad dal', 22], ['Water', 15], ['Salt', 1]],
    usda('Idli'),
  ],
  [
    'Medu vada',
    ['vada', 'medu vada', 'urad vada', 'vadai'],
    260, 6.0, 25, 15, 2.5, 0.6, 1.3, 30,
    [['Urad dal', 58], ['Onion', 10], ['Cooking oil', 26], ['Curry leaf', 3], ['Salt', 3]],
    ifct('Medu vada'),
  ],
  [
    'Sambar',
    ['sambar', 'sambhar', 'lentil sambar'],
    73, 3.0, 9.9, 2.7, 2.0, 1.2, 1.0, 150,
    [['Toor dal', 30], ['Tamarind water', 26], ['Vegetables', 24], ['Onion', 10], ['Sambar powder', 4], ['Cooking oil', 4], ['Salt', 2]],
    ifct('Sambar'),
  ],
  [
    'Poha',
    ['poha', 'pohe', 'flattened rice', 'aval'],
    165, 3.0, 28, 5.0, 1.2, 0.6, 1.0, 150,
    [['Flattened rice', 62], ['Onion', 14], ['Potato', 10], ['Cooking oil', 10], ['Peanuts', 2], ['Salt', 1], ['Curry leaf', 1]],
    ifct('Poha'),
  ],
  [
    'Upma',
    ['upma', 'rava upma', 'uppuma'],
    120, 3.0, 18, 3.5, 2.0, 0.8, 1.0, 170,
    [['Semolina', 52], ['Water', 30], ['Vegetables', 9], ['Cooking oil', 6], ['Salt', 2], ['Mustard seed', 1]],
    ifct('Upma'),
  ],
  [
    'White rice, cooked',
    ['rice', 'cooked rice', 'steamed rice', 'white rice', 'plain rice', 'boiled rice', 'chawal'],
    130, 2.69, 28.17, 0.28, 0.4, 0.05, 0.01, 180,
    [['Milled rice', 34], ['Water', 65], ['Salt', 1]],
    usda('Rice, white, long-grain, cooked'),
  ],
  [
    'Chapati',
    ['chapati', 'chapatti', 'roti', 'phulka', 'wheat roti', 'whole wheat roti'],
    260, 8.5, 48, 4.5, 3.9, 1.5, 0.6, 40,
    [['Whole wheat flour', 62], ['Water', 30], ['Cooking oil', 6], ['Salt', 2]],
    usda('Bread, chapati or roti, whole wheat'),
  ],
  [
    'Aloo paratha',
    ['paratha', 'aloo paratha', 'parantha', 'stuffed paratha'],
    260, 5.0, 38, 9.0, 3.2, 1.6, 1.1, 100,
    [['Whole wheat flour', 45], ['Potato', 30], ['Ghee', 12], ['Onion', 6], ['Spices', 4], ['Salt', 3]],
    ifct('Aloo paratha'),
  ],
  [
    'Puri',
    ['puri', 'poori'],
    366, 6.5, 44, 18, 2.8, 1.0, 1.0, 30,
    [['Whole wheat flour', 55], ['Water', 22], ['Cooking oil', 21], ['Salt', 2]],
    ifct('Puri'),
  ],
  [
    'Naan',
    ['naan', 'tandoori naan', 'butter naan'],
    300, 8.5, 48, 8.0, 2.4, 2.6, 1.2, 90,
    [['Refined flour', 52], ['Water', 22], ['Curd', 8], ['Cooking oil', 8], ['Yeast', 6], ['Salt', 2], ['Sugar', 2]],
    usda('Leavening agents, naan'),
  ],
  [
    'Samosa',
    ['samosa', 'samoosa', 'aloo samosa'],
    290, 5.5, 34, 15, 3.0, 1.5, 1.2, 90,
    [['Potato', 34], ['Refined flour', 26], ['Cooking oil', 18], ['Peas', 10], ['Onion', 6], ['Spices', 4], ['Salt', 2]],
    ifct('Samosa'),
  ],
  [
    'Kachori',
    ['kachori', 'kachodi', 'katchori', 'pyaz kachori'],
    370, 7.0, 41, 20, 4.0, 2.0, 1.5, 60,
    [['Refined flour', 42], ['Lentil filling', 20], ['Cooking oil', 26], ['Spices', 8], ['Salt', 4]],
    ifct('Kachori'),
  ],
  [
    'Bread pakoda',
    ['bread pakoda', 'bread pakora', 'bread bajji'],
    300, 6.5, 33, 16, 2.2, 2.0, 1.5, 100,
    [['Bread', 45], ['Gram flour', 20], ['Potato filling', 12], ['Cooking oil', 20], ['Spices', 2], ['Salt', 1]],
    ifct('Bread pakoda'),
  ],
  [
    'Bhajiya',
    ['bhajiya', 'bhaji', 'pakora', 'pakoda', 'onion bhaji', 'fritters'],
    250, 6.0, 22, 15, 3.0, 2.0, 1.8, 45,
    [['Gram flour', 40], ['Onion', 32], ['Cooking oil', 20], ['Spices', 5], ['Salt', 3]],
    ifct('Pakora'),
  ],
  [
    'Dhokla',
    ['dhokla', 'khaman dhokla', 'khaman'],
    160, 6.0, 24, 4.0, 1.5, 1.5, 1.2, 40,
    [['Gram flour', 48], ['Water', 32], ['Curd', 8], ['Sugar', 4], ['Cooking oil', 5], ['Salt', 3]],
    ifct('Dhokla'),
  ],
  [
    'Dal (lentil curry)',
    ['dal', 'daal', 'dhal', 'dal tadka', 'toor dal', 'lentil curry', 'moong dal', 'masoor dal'],
    95, 6.0, 12, 3.0, 3.5, 1.0, 0.9, 150,
    [['Lentil', 28], ['Water', 58], ['Onion', 5], ['Tomato', 4], ['Ghee', 3], ['Spices', 1], ['Salt', 1]],
    ifct('Dal, cooked'),
  ],
  [
    'Chole (chickpea curry)',
    ['chole', 'chana masala', 'chickpea curry', 'chhole'],
    130, 7.0, 17, 4.0, 5.0, 2.0, 1.0, 200,
    [['Chickpeas', 42], ['Water', 38], ['Onion', 8], ['Tomato', 7], ['Cooking oil', 3], ['Spices', 1], ['Salt', 1]],
    ifct('Chole'),
  ],
  [
    'Rajma (kidney bean curry)',
    ['rajma', 'kidney bean curry', 'rajma curry'],
    110, 6.5, 17, 2.0, 5.5, 1.5, 0.9, 200,
    [['Kidney beans', 40], ['Water', 42], ['Onion', 8], ['Tomato', 7], ['Cooking oil', 2], ['Spices', 1]],
    ifct('Rajma'),
  ],
  [
    'Soya chunks, cooked',
    ['soya chunks', 'soyabean', 'soybean', 'soya bean', 'soya nuggets', 'textured soy protein'],
    145, 18, 9, 3.5, 3.0, 1.0, 0.8, 120,
    [['Soya chunks (dry)', 25], ['Water', 65], ['Onion', 5], ['Tomato', 4], ['Cooking oil', 1]],
    usda('Soybeans, mature seeds, cooked'),
  ],
  [
    'Paneer',
    ['paneer', 'cottage cheese block', 'indian cheese'],
    265, 18.3, 3.4, 20.8, 0, 1.2, 0.6, 100,
    [['Milk', 88], ['Lemon juice', 11], ['Salt', 1]],
    usda('Cheese, paneer'),
  ],
  [
    'Paneer butter masala',
    ['paneer butter masala', 'paneer makhani', 'shahi paneer', 'paneer curry', 'palak paneer', 'paneer tikka masala'],
    220, 8.5, 8.0, 17, 1.8, 4.0, 1.0, 180,
    [['Paneer', 32], ['Tomato gravy', 40], ['Cream', 12], ['Butter', 8], ['Onion', 6], ['Spices', 2]],
    ifct('Paneer butter masala'),
  ],
  [
    'Chicken curry',
    ['chicken curry', 'chicken masala', 'chicken gravy', 'murgh curry', 'country chicken curry'],
    140, 14, 3.2, 8.2, 0.7, 1.2, 1.0, 200,
    [['Chicken', 55], ['Onion', 15], ['Tomato', 12], ['Curd', 6], ['Cooking oil', 8], ['Spices', 3], ['Salt', 1]],
    ifct('Chicken curry'),
  ],
  [
    'Butter chicken',
    ['butter chicken', 'murgh makhani'],
    190, 13, 6.0, 13, 1.2, 3.5, 1.0, 200,
    [['Chicken', 52], ['Tomato gravy', 24], ['Cream', 12], ['Butter', 8], ['Spices', 3], ['Salt', 1]],
    ifct('Butter chicken'),
  ],
  [
    'Tandoori chicken',
    ['tandoori chicken', 'chicken tikka', 'grilled chicken', 'roast chicken'],
    180, 28, 3.0, 6.0, 0.3, 1.2, 1.2, 150,
    [['Chicken', 88], ['Curd', 6], ['Spices', 4], ['Cooking oil', 1], ['Salt', 1]],
    usda('Chicken, broilers or fryers, meat only, cooked'),
  ],
  [
    'Chicken biryani',
    ['biryani', 'biriyani', 'chicken biryani', 'hyderabadi biryani'],
    180, 8.0, 22, 7.0, 1.2, 1.0, 1.1, 300,
    [['Basmati rice', 46], ['Chicken', 28], ['Curd', 8], ['Onion', 8], ['Ghee', 6], ['Spices', 3], ['Salt', 1]],
    ifct('Chicken biryani'),
  ],
  [
    'Mutton curry',
    ['mutton', 'mutton curry', 'lamb curry', 'rogan josh', 'goat curry', 'mutton masala'],
    200, 17, 3.4, 13.5, 0.8, 1.2, 1.1, 200,
    [['Mutton', 55], ['Onion', 16], ['Tomato', 10], ['Curd', 6], ['Cooking oil', 9], ['Spices', 3], ['Salt', 1]],
    ifct('Mutton curry'),
  ],
  [
    'Fish curry',
    ['fish curry', 'fish masala', 'fish molee', 'meen curry'],
    140, 13, 3.2, 8.5, 0.6, 1.0, 1.0, 200,
    [['Fish', 55], ['Onion', 12], ['Tomato', 10], ['Coconut milk', 14], ['Cooking oil', 6], ['Spices', 2], ['Salt', 1]],
    ifct('Fish curry'),
  ],
  [
    'Fried fish',
    ['fried fish', 'fish fry', 'fish cutlet', 'fish fingers'],
    210, 14, 14, 11, 0.8, 1.0, 1.2, 120,
    [['Fish', 58], ['Gram flour', 10], ['Semolina', 8], ['Cooking oil', 18], ['Spices', 4], ['Salt', 2]],
    ifct('Fish fry'),
  ],
  [
    'Fish, cooked',
    ['fish', 'grilled fish', 'steamed fish', 'baked fish', 'rohu', 'salmon'],
    130, 20, 0, 5.0, 0, 0, 0.2, 150,
    [['Fish', 98], ['Salt', 1], ['Cooking oil', 1]],
    usda('Fish, cooked, dry heat'),
  ],
  [
    'Prawns, cooked',
    ['prawns', 'prawn', 'shrimp', 'shrimps', 'shrims', 'jhinga', 'prawn masala', 'prawn curry'],
    130, 20, 4.0, 4.0, 0.4, 0.5, 1.0, 150,
    [['Prawns', 70], ['Onion', 12], ['Tomato', 8], ['Cooking oil', 6], ['Spices', 3], ['Salt', 1]],
    usda('Crustaceans, shrimp, cooked'),
  ],
  [
    'Crab, cooked',
    ['crab', 'crabs', 'crab curry', 'crab masala'],
    130, 17, 4.5, 5.5, 0.4, 0.5, 1.0, 150,
    [['Crab meat', 65], ['Onion', 14], ['Tomato', 8], ['Coconut', 6], ['Cooking oil', 4], ['Spices', 2], ['Salt', 1]],
    usda('Crustaceans, crab, cooked'),
  ],
  [
    'Egg curry',
    ['egg curry', 'anda curry', 'egg masala'],
    150, 10, 4.0, 10, 0.6, 1.2, 1.0, 180,
    [['Egg', 45], ['Onion', 20], ['Tomato', 14], ['Cooking oil', 12], ['Spices', 4], ['Salt', 1]],
    ifct('Egg curry'),
  ],
  [
    'Mixed vegetable curry',
    ['vegetables', 'vegetable curry', 'mixed veg', 'mix veg', 'mixed vegetables', 'sabzi', 'subzi', 'veg curry', 'stir fried vegetables'],
    90, 2.5, 8.0, 5.5, 3.2, 2.0, 0.9, 150,
    [['Mixed vegetables', 72], ['Onion', 10], ['Tomato', 8], ['Cooking oil', 8], ['Spices', 1], ['Salt', 1]],
    ifct('Mixed vegetable curry'),
  ],
  [
    'Vegetable pulao',
    ['pulao', 'pulav', 'veg pulao', 'vegetable rice', 'jeera rice'],
    160, 3.5, 26, 4.5, 1.6, 0.8, 0.9, 250,
    [['Basmati rice', 58], ['Mixed vegetables', 16], ['Water', 14], ['Ghee', 6], ['Spices', 3], ['Salt', 1], ['Onion', 2]],
    ifct('Vegetable pulao'),
  ],
  [
    'Pav bhaji',
    ['pav bhaji', 'bhaji pav'],
    180, 4.0, 22, 8.0, 3.0, 3.0, 1.2, 250,
    [['Mixed vegetables', 55], ['Butter', 14], ['Pav bread', 18], ['Onion', 6], ['Tomato', 4], ['Spices', 2], ['Salt', 1]],
    ifct('Pav bhaji'),
  ],
  [
    'Vada pav',
    ['vada pav', 'wada pav'],
    300, 7.0, 38, 13, 2.6, 2.5, 1.5, 150,
    [['Pav bread', 42], ['Potato vada', 40], ['Cooking oil', 13], ['Chutney', 3], ['Salt', 2]],
    ifct('Vada pav'),
  ],
  [
    'Khichdi',
    ['khichdi', 'khichri', 'moong dal khichdi'],
    120, 4.5, 18, 3.0, 2.2, 0.8, 0.9, 250,
    [['Rice', 38], ['Moong dal', 22], ['Water', 32], ['Ghee', 4], ['Spices', 2], ['Salt', 2]],
    ifct('Khichdi'),
  ],
  [
    'Curd',
    ['curd', 'dahi', 'yoghurt', 'yogurt', 'raita'],
    60, 3.4, 4.6, 3.2, 0, 4.6, 0.5, 150,
    [['Milk', 96], ['Curd culture', 3], ['Salt', 1]],
    usda('Yogurt, plain, whole milk'),
  ],
  [
    'Coconut chutney',
    ['chutney', 'coconut chutney', 'nariyal chutney'],
    90, 2.0, 5.0, 7.0, 2.5, 2.0, 1.0, 40,
    [['Coconut', 45], ['Water', 30], ['Roasted gram', 8], ['Green chilli', 6], ['Mustard seed', 4], ['Cooking oil', 5], ['Salt', 2]],
    ifct('Coconut chutney'),
  ],
  [
    'Rice kheer',
    ['kheer', 'rice kheer', 'payasam', 'kheer sweet'],
    145, 3.5, 22, 4.5, 0.3, 15, 0.1, 150,
    [['Milk', 62], ['Rice', 14], ['Sugar', 18], ['Ghee', 3], ['Nuts', 2], ['Cardamom', 1]],
    ifct('Rice kheer'),
  ],
  [
    'Curd rice',
    ['curd rice', 'dahi chawal', 'thayir sadam'],
    130, 3.5, 22, 3.2, 0.6, 2.0, 0.8, 200,
    [['Rice', 62], ['Curd', 30], ['Cooking oil', 3], ['Mustard seed', 2], ['Curry leaf', 2], ['Salt', 1]],
    ifct('Curd rice'),
  ],
  [
    'Rasgulla',
    ['rasgulla', 'rosogolla', 'rasgulla sweet'],
    186, 4.0, 36, 2.5, 0, 30, 0.05, 60,
    [['Milk', 52], ['Sugar syrup', 46], ['Lemon juice', 2]],
    ifct('Rasgulla'),
  ],
  [
    'Gulab jamun',
    ['gulab jamun', 'gulabjamun', 'gulab jamoon'],
    285, 7.3, 41.8, 10.3, 0.3, 30, 0.1, 33,
    [['Khoya', 40], ['Refined flour', 12], ['Sugar syrup', 40], ['Cooking oil', 7], ['Cardamom', 1]],
    ifct('Gulab jamun'),
  ],
  [
    'Jalebi',
    ['jalebi', 'jilebi'],
    330, 2.7, 50, 13.7, 0.2, 30, 0.2, 30,
    [['Refined flour', 42], ['Sugar syrup', 38], ['Cooking oil', 17], ['Curd', 2], ['Food colour', 1]],
    ifct('Jalebi'),
  ],
  [
    'Laddu',
    ['laddu', 'ladoo', 'besan laddu', 'motichoor laddu'],
    450, 9.0, 54, 22, 1.8, 35, 0.1, 40,
    [['Gram flour', 36], ['Ghee', 26], ['Sugar', 34], ['Cardamom', 2], ['Nuts', 2]],
    ifct('Laddu'),
  ],
  [
    'Barfi',
    ['barfi', 'burfi', 'milk barfi', 'kaju katli'],
    430, 10, 50, 22, 0.5, 38, 0.1, 30,
    [['Khoya', 46], ['Sugar', 38], ['Ghee', 12], ['Cardamom', 2], ['Nuts', 2]],
    ifct('Milk barfi'),
  ],
  [
    'Rasmalai',
    ['rasmalai', 'ras malai'],
    182, 7.5, 20.6, 8.2, 0, 17, 0.1, 80,
    [['Milk', 62], ['Paneer', 18], ['Sugar', 16], ['Saffron', 2], ['Nuts', 2]],
    ifct('Rasmalai'),
  ],
]

export const REFERENCE_FOODS = ROWS.map(
  ([name, aliases, kcal, protein, carbs, fat, fiber, sugar, salt, serving, ingredients, source]) => ({
    name,
    aliases: [...new Set([name.toLowerCase(), ...aliases.map((a) => a.toLowerCase())])],
    per100: { kcal, protein, carbs, fat, fiber, sugar, salt },
    serving,
    ingredients: ingredients.map(([ingredient, share]) => ({ name: ingredient, share })),
    source,
  }),
)

const normalize = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const padded = (value) => ` ${value} `

/**
 * The reference record for a food name, or null.
 *
 * The alias must appear in the name as whole words. The longest matching alias
 * wins, so a specific name ("masala dosa") beats a general one ("dosa") and
 * "rice kheer" is not read as plain rice.
 */
export function matchReference(name) {
  const query = normalize(name)
  if (!query) return null
  const haystack = padded(query)
  let best = null
  for (const entry of REFERENCE_FOODS) {
    for (const alias of entry.aliases) {
      if (!alias || !haystack.includes(padded(alias))) continue
      const score = alias.length * 10 + alias.split(' ').length
      if (!best || score > best.score) best = { entry, score }
    }
  }
  return best ? best.entry : null
}

/** The compact name list given to the vision model, so names stay consistent. */
export function referenceNames(limit = 60) {
  return REFERENCE_FOODS.slice(0, limit).map((entry) => entry.name)
}

/** A research result built from the reference table, in the same shape as the web stage. */
export function referenceResearch(entry, grams) {
  const factor = grams > 0 ? grams / 100 : entry.serving / 100
  const round = (value, digits = 1) => {
    const f = 10 ** digits
    return Math.round(value * f) / f
  }
  const totals = (value) => round(value * factor, value * factor < 10 ? 2 : 0)
  return {
    name: entry.name,
    match: {
      title: entry.source.title,
      url: entry.source.url,
      summary: `Reference record for ${entry.name}: ${entry.per100.kcal} kcal, ${entry.per100.protein} g protein, ${entry.per100.carbs} g carbohydrate and ${entry.per100.fat} g fat per 100 g.`,
      confidence: 'high',
    },
    ingredients: entry.ingredients.map((row) => row.name),
    nutrients: [
      ['Energy', entry.per100.kcal, 'kcal'],
      ['Protein', entry.per100.protein, 'g'],
      ['Carbohydrate', entry.per100.carbs, 'g'],
      ['Fat', entry.per100.fat, 'g'],
      ['Fibre', entry.per100.fiber, 'g'],
      ['Sugar', entry.per100.sugar, 'g'],
      ['Salt', entry.per100.salt, 'g'],
    ]
      .filter(([, amount]) => Number.isFinite(Number(amount)))
      .map(([label, amount, unit]) => ({
        name: label,
        amount,
        unit,
        percentDailyValue: null,
      })),
    sources: [{ title: entry.source.title, url: entry.source.url }],
    reference: {
      name: entry.name,
      serving: entry.serving,
      per100: entry.per100,
      portion: {
        grams: Math.round(grams > 0 ? grams : entry.serving),
        kcal: totals(entry.per100.kcal),
        protein: totals(entry.per100.protein),
        carbs: totals(entry.per100.carbs),
        fat: totals(entry.per100.fat),
      },
    },
  }
}
