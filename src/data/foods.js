import { DISH_FOODS } from './dishes.js'

/**
 * Local nutrition reference dataset.
 *
 * Values are approximate per-100 g edible portion, compiled from public
 * reference tables (USDA FoodData Central style values) and rounded. They are
 * generic estimates for typical preparations — not a measurement of any
 * specific plate of food. `serving` is a typical single-portion weight in grams
 * used as the starting point for portion estimation.
 *
 * Format: [id, name, category, kcal, protein, carbs, fat, fibre, sugar, serving, emoji]
 */
const ROWS = [
  // Fruit
  ['apple', 'Apple', 'Fruit', 52, 0.3, 13.8, 0.2, 2.4, 10.4, 150, '🍎'],
  ['banana', 'Banana', 'Fruit', 89, 1.1, 22.8, 0.3, 2.6, 12.2, 118, '🍌'],
  ['orange', 'Orange', 'Fruit', 47, 0.9, 11.8, 0.1, 2.4, 9.4, 140, '🍊'],
  ['strawberry', 'Strawberries', 'Fruit', 32, 0.7, 7.7, 0.3, 2.0, 4.9, 120, '🍓'],
  ['blueberry', 'Blueberries', 'Fruit', 57, 0.7, 14.5, 0.3, 2.4, 10.0, 100, '🫐'],
  ['grapes', 'Grapes', 'Fruit', 69, 0.7, 18.1, 0.2, 0.9, 15.5, 120, '🍇'],
  ['mango', 'Mango', 'Fruit', 60, 0.8, 15.0, 0.4, 1.6, 13.7, 165, '🥭'],
  ['pineapple', 'Pineapple', 'Fruit', 50, 0.5, 13.1, 0.1, 1.4, 9.9, 165, '🍍'],
  ['watermelon', 'Watermelon', 'Fruit', 30, 0.6, 7.6, 0.2, 0.4, 6.2, 280, '🍉'],
  ['avocado', 'Avocado', 'Fruit', 160, 2.0, 8.5, 14.7, 6.7, 0.7, 100, '🥑'],

  // Vegetables
  ['tomato', 'Tomato', 'Vegetable', 18, 0.9, 3.9, 0.2, 1.2, 2.6, 120, '🍅'],
  ['carrot', 'Carrot', 'Vegetable', 41, 0.9, 9.6, 0.2, 2.8, 4.7, 80, '🥕'],
  ['broccoli', 'Broccoli', 'Vegetable', 34, 2.8, 6.6, 0.4, 2.6, 1.7, 90, '🥦'],
  ['spinach', 'Spinach', 'Vegetable', 23, 2.9, 3.6, 0.4, 2.2, 0.4, 60, '🥬'],
  ['lettuce', 'Lettuce', 'Vegetable', 15, 1.4, 2.9, 0.2, 1.3, 0.8, 60, '🥬'],
  ['cucumber', 'Cucumber', 'Vegetable', 15, 0.7, 3.6, 0.1, 0.5, 1.7, 100, '🥒'],
  ['bell pepper', 'Bell pepper', 'Vegetable', 31, 1.0, 6.0, 0.3, 2.1, 4.2, 100, '🫑'],
  ['potato', 'Potato', 'Vegetable', 87, 2.0, 20.1, 0.1, 2.2, 0.9, 150, '🥔'],
  ['sweet potato', 'Sweet potato', 'Vegetable', 86, 1.6, 20.1, 0.1, 3.0, 4.2, 150, '🍠'],
  ['corn', 'Sweetcorn', 'Vegetable', 96, 3.4, 21.0, 1.5, 2.4, 4.5, 120, '🌽'],
  ['mushroom', 'Mushrooms', 'Vegetable', 22, 3.1, 3.3, 0.3, 1.0, 2.0, 80, '🍄'],

  // Grains & starches
  ['rice', 'White rice, cooked', 'Grains', 130, 2.7, 28.2, 0.3, 0.4, 0.1, 180, '🍚'],
  ['brown rice', 'Brown rice, cooked', 'Grains', 123, 2.7, 25.6, 1.0, 1.6, 0.4, 180, '🍚'],
  ['pasta', 'Pasta, cooked', 'Grains', 158, 5.8, 30.9, 0.9, 1.8, 0.6, 180, '🍝'],
  ['bread', 'Bread', 'Grains', 265, 9.0, 49.0, 3.2, 2.7, 5.7, 60, '🍞'],
  ['quinoa', 'Quinoa, cooked', 'Grains', 120, 4.4, 21.3, 1.9, 2.8, 0.9, 150, '🌾'],
  ['oats', 'Oats, dry', 'Grains', 389, 16.9, 66.3, 6.9, 10.6, 1.0, 50, '🥣'],
  ['tortilla', 'Tortilla', 'Grains', 310, 8.2, 51.0, 8.0, 3.5, 2.5, 60, '🫓'],
  ['noodles', 'Noodles, cooked', 'Grains', 138, 4.5, 25.2, 2.1, 1.2, 0.4, 180, '🍜'],

  // Protein
  ['egg', 'Egg', 'Protein', 155, 12.6, 1.1, 10.6, 0.0, 1.1, 100, '🥚'],
  ['chicken', 'Chicken breast', 'Protein', 165, 31.0, 0.0, 3.6, 0.0, 0.0, 150, '🍗'],
  ['beef', 'Beef steak', 'Protein', 250, 26.0, 0.0, 15.0, 0.0, 0.0, 150, '🥩'],
  ['salmon', 'Salmon', 'Protein', 208, 20.4, 0.0, 13.4, 0.0, 0.0, 140, '🐟'],
  ['tuna', 'Tuna', 'Protein', 132, 28.0, 0.0, 1.3, 0.0, 0.0, 120, '🐟'],
  ['shrimp', 'Shrimp', 'Protein', 99, 24.0, 0.2, 0.3, 0.0, 0.0, 100, '🍤'],
  ['tofu', 'Tofu', 'Protein', 76, 8.1, 1.9, 4.8, 0.3, 0.6, 120, '⬜'],
  ['lentils', 'Lentils, cooked', 'Protein', 116, 9.0, 20.1, 0.4, 7.9, 1.8, 150, '🫘'],
  ['chickpeas', 'Chickpeas, cooked', 'Protein', 164, 8.9, 27.4, 2.6, 7.6, 4.8, 120, '🫘'],
  ['black beans', 'Black beans, cooked', 'Protein', 132, 8.9, 23.7, 0.5, 8.7, 0.3, 120, '🫘'],
  ['bacon', 'Bacon', 'Protein', 541, 37.0, 1.4, 42.0, 0.0, 0.0, 30, '🥓'],

  // Dairy
  ['milk', 'Milk', 'Dairy', 61, 3.2, 4.8, 3.3, 0.0, 5.1, 250, '🥛'],
  ['yogurt', 'Yoghurt, plain', 'Dairy', 61, 3.5, 4.7, 3.3, 0.0, 4.7, 170, '🥣'],
  ['cheddar', 'Cheddar cheese', 'Dairy', 403, 24.9, 1.3, 33.1, 0.0, 0.5, 30, '🧀'],
  ['cottage cheese', 'Cottage cheese', 'Dairy', 98, 11.1, 3.4, 4.3, 0.0, 2.7, 120, '🧀'],
  ['butter', 'Butter', 'Fats & oils', 717, 0.9, 0.1, 81.1, 0.0, 0.1, 14, '🧈'],
  ['olive oil', 'Olive oil', 'Fats & oils', 884, 0.0, 0.0, 100.0, 0.0, 0.0, 14, '🫒'],
  ['almonds', 'Almonds', 'Fats & oils', 579, 21.2, 21.6, 49.9, 12.5, 4.4, 30, '🌰'],
  ['peanut butter', 'Peanut butter', 'Fats & oils', 588, 25.1, 20.0, 50.0, 6.0, 9.2, 32, '🥜'],
  ['walnuts', 'Walnuts', 'Fats & oils', 654, 15.2, 13.7, 65.2, 6.7, 2.6, 28, '🌰'],

  // Snacks & desserts
  ['chocolate', 'Chocolate', 'Snacks', 546, 4.9, 61.2, 31.3, 3.4, 47.9, 30, '🍫'],
  ['cookie', 'Cookie', 'Snacks', 488, 5.4, 64.1, 24.1, 1.9, 38.2, 30, '🍪'],
  ['granola bar', 'Granola bar', 'Snacks', 471, 10.0, 64.0, 20.0, 5.0, 29.0, 40, '🍫'],
  ['popcorn', 'Popcorn', 'Snacks', 387, 12.9, 77.8, 4.5, 14.5, 0.9, 30, '🍿'],
  ['ice cream', 'Ice cream', 'Desserts', 207, 3.5, 23.6, 11.0, 0.7, 21.2, 100, '🍨'],
  ['donut', 'Donut', 'Desserts', 452, 4.9, 51.3, 25.0, 1.9, 25.5, 70, '🍩'],
  ['cake', 'Cake', 'Desserts', 347, 5.0, 50.0, 14.0, 0.8, 32.0, 90, '🍰'],
  ['croissant', 'Croissant', 'Desserts', 406, 8.2, 45.8, 21.0, 2.6, 11.3, 60, '🥐'],

  // Fast food
  ['pizza', 'Pizza', 'Fast food', 266, 11.4, 33.0, 9.7, 2.3, 3.6, 125, '🍕'],
  ['hamburger', 'Hamburger', 'Fast food', 254, 12.2, 30.3, 9.2, 1.5, 5.6, 200, '🍔'],
  ['fries', 'French fries', 'Fast food', 312, 3.4, 41.4, 15.0, 3.8, 0.3, 130, '🍟'],
  ['hot dog', 'Hot dog', 'Fast food', 290, 10.3, 24.3, 17.0, 2.3, 6.0, 100, '🌭'],
  ['sandwich', 'Sandwich', 'Fast food', 250, 11.0, 28.0, 10.0, 2.0, 4.0, 200, '🥪'],
  ['taco', 'Taco', 'Fast food', 226, 8.9, 20.9, 12.7, 3.1, 1.2, 100, '🌮'],
  ['fried chicken', 'Fried chicken', 'Fast food', 246, 19.6, 10.2, 13.9, 0.5, 0.2, 150, '🍗'],
]

const BASE_FOODS = ROWS.map(
  ([id, name, category, kcal, protein, carbs, fat, fiber, sugar, serving, emoji]) => ({
    id,
    name,
    category,
    serving,
    emoji,
    per100: { kcal, protein, carbs, fat, fiber, sugar },
  }),
)

// Dish records cover every class the trained food classifier can recognise.
export const FOODS = [...BASE_FOODS, ...DISH_FOODS]

export const FOOD_BY_ID = Object.fromEntries(FOODS.map((f) => [f.id, f]))

export const CATEGORIES = [...new Set(FOODS.map((f) => f.category))]

export const CATEGORY_ACCENT = {
  Fruit: '#E9B44C',
  Vegetable: '#4F8A5B',
  Grains: '#C9A227',
  Protein: '#B4574B',
  Dairy: '#8FA7C4',
  'Fats & oils': '#8A9A5B',
  Snacks: '#B98A5E',
  Meals: '#4F8A5B',
  Desserts: '#C77C9B',
  'Fast food': '#C4703F',
}

export function getFood(id) {
  return FOOD_BY_ID[id] || null
}

export function searchFoods(query, limit = 40) {
  const q = (query || '').trim().toLowerCase()
  if (!q) return FOODS.slice(0, limit)
  const starts = []
  const contains = []
  for (const food of FOODS) {
    const name = food.name.toLowerCase()
    if (name.startsWith(q)) starts.push(food)
    else if (name.includes(q) || food.category.toLowerCase().includes(q)) contains.push(food)
  }
  return [...starts, ...contains].slice(0, limit)
}
