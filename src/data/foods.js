import { DISH_FOODS } from './dishes.js'

/**
 * Local nutrition reference dataset.
 *
 * Every row is copied from a named USDA FoodData Central record (SR Legacy
 * 2018-04 or FNDDS 2021-2023), per 100 g edible portion. So the numbers a scan
 * produces are the same ones published by USDA for that food, scaled to the
 * portion the user sets — not values invented for this app.
 *
 * `serving` is a typical single-portion weight in grams used as the starting
 * point for portion estimation; it is a portion choice, not a USDA figure.
 *
 * Format: [id, name, category, kcal, protein, carbs, fat, fibre, sugar, serving, emoji]
 */
const ROWS = [
  // Fruit
  ['apple', 'Apple', 'Fruit', 52, 0.26, 13.81, 0.17, 2.4, 10.39, 150, '🍎'],
  ['banana', 'Banana', 'Fruit', 89, 1.09, 22.84, 0.33, 2.6, 12.23, 118, '🍌'],
  ['orange', 'Orange', 'Fruit', 47, 0.94, 11.75, 0.12, 2.4, 9.35, 140, '🍊'],
  ['strawberry', 'Strawberries', 'Fruit', 32, 0.67, 7.68, 0.3, 2, 4.89, 120, '🍓'],
  ['blueberry', 'Blueberries', 'Fruit', 57, 0.74, 14.49, 0.33, 2.4, 9.96, 100, '🫐'],
  ['grapes', 'Grapes', 'Fruit', 69, 0.72, 18.1, 0.16, 0.9, 15.48, 120, '🍇'],
  ['mango', 'Mango', 'Fruit', 60, 0.82, 14.98, 0.38, 1.6, 13.66, 165, '🥭'],
  ['pineapple', 'Pineapple', 'Fruit', 50, 0.54, 13.12, 0.12, 1.4, 9.85, 165, '🍍'],
  ['watermelon', 'Watermelon', 'Fruit', 30, 0.61, 7.55, 0.15, 0.4, 6.2, 280, '🍉'],
  ['avocado', 'Avocado', 'Fruit', 160, 2, 8.53, 14.66, 6.7, 0.66, 100, '🥑'],

  // Vegetables
  ['tomato', 'Tomato', 'Vegetable', 18, 0.88, 3.89, 0.2, 1.2, 2.63, 120, '🍅'],
  ['carrot', 'Carrot', 'Vegetable', 41, 0.93, 9.58, 0.24, 2.8, 4.74, 80, '🥕'],
  ['broccoli', 'Broccoli', 'Vegetable', 34, 2.82, 6.64, 0.37, 2.6, 1.7, 90, '🥦'],
  ['spinach', 'Spinach', 'Vegetable', 23, 2.86, 3.63, 0.39, 2.2, 0.42, 60, '🥬'],
  ['lettuce', 'Lettuce', 'Vegetable', 14, 0.9, 2.97, 0.14, 1.2, 1.97, 60, '🥬'],
  ['cucumber', 'Cucumber', 'Vegetable', 15, 0.65, 3.63, 0.11, 0.5, 1.67, 100, '🥒'],
  ['bell pepper', 'Bell pepper', 'Vegetable', 26, 0.99, 6.03, 0.3, 2.1, 4.2, 100, '🫑'],
  ['potato', 'Potato', 'Vegetable', 77, 2.05, 17.49, 0.09, 2.1, 0.82, 150, '🥔'],
  ['sweet potato', 'Sweet potato', 'Vegetable', 86, 1.57, 20.12, 0.05, 3, 4.18, 150, '🍠'],
  ['corn', 'Sweetcorn', 'Vegetable', 96, 3.41, 20.98, 1.5, 2.4, 4.54, 120, '🌽'],
  ['mushroom', 'Mushrooms', 'Vegetable', 22, 3.09, 3.26, 0.34, 1, 1.98, 80, '🍄'],

  // Grains & starches
  ['rice', 'White rice, cooked', 'Grains', 130, 2.69, 28.17, 0.28, 0.4, 0.05, 180, '🍚'],
  ['brown rice', 'Brown rice, cooked', 'Grains', 123, 2.74, 25.58, 0.97, 1.6, 0.24, 180, '🍚'],
  ['pasta', 'Pasta, cooked', 'Grains', 158, 5.8, 30.86, 0.93, 1.8, 0.56, 180, '🍝'],
  ['bread', 'Bread', 'Grains', 266, 8.85, 49.42, 3.33, 2.7, 5.67, 60, '🍞'],
  ['quinoa', 'Quinoa, cooked', 'Grains', 120, 4.4, 21.3, 1.92, 2.8, 0.87, 150, '🌾'],
  ['oats', 'Oats, dry', 'Grains', 379, 13.15, 67.7, 6.52, 10.1, 0.99, 50, '🥣'],
  ['tortilla', 'Tortilla', 'Grains', 306, 8.2, 49.38, 7.99, 3.5, 3.71, 60, '🫓'],
  ['noodles', 'Noodles, cooked', 'Grains', 138, 4.54, 25.16, 2.07, 1.2, 0.4, 180, '🍜'],

  // Protein
  ['egg', 'Egg', 'Protein', 143, 12.56, 0.72, 9.51, 0, 0.37, 100, '🥚'],
  ['chicken', 'Chicken breast', 'Protein', 165, 31.02, 0, 3.57, 0, 0, 150, '🍗'],
  ['beef', 'Beef steak', 'Protein', 183, 30.55, 0, 5.79, 0, 0, 150, '🥩'],
  ['salmon', 'Salmon', 'Protein', 206, 22.1, 0, 12.35, 0, 0, 140, '🐟'],
  ['tuna', 'Tuna', 'Protein', 116, 25.51, 0, 0.82, 0, 0, 120, '🐟'],
  ['shrimp', 'Shrimp', 'Protein', 99, 23.98, 0.2, 0.28, 0, 0, 100, '🍤'],
  ['tofu', 'Tofu', 'Protein', 76, 8.08, 1.87, 4.78, 0.3, 0.62, 120, '⬜'],
  ['lentils', 'Lentils, cooked', 'Protein', 116, 9.02, 20.13, 0.38, 7.9, 1.8, 150, '🫘'],
  ['chickpeas', 'Chickpeas, cooked', 'Protein', 164, 8.86, 27.42, 2.59, 7.6, 4.8, 120, '🫘'],
  ['black beans', 'Black beans, cooked', 'Protein', 132, 8.86, 23.71, 0.54, 8.7, 0.32, 120, '🫘'],
  ['bacon', 'Bacon', 'Protein', 548, 35.73, 1.35, 43.27, 0, 0, 30, '🥓'],

  // Dairy
  ['milk', 'Milk', 'Dairy', 61, 3.15, 4.8, 3.25, 0, 5.05, 250, '🥛'],
  ['yogurt', 'Yoghurt, plain', 'Dairy', 61, 3.47, 4.66, 3.25, 0, 4.66, 170, '🥣'],
  ['cheddar', 'Cheddar cheese', 'Dairy', 409, 23.3, 2.44, 34, 0, 0.33, 30, '🧀'],
  ['cottage cheese', 'Cottage cheese', 'Dairy', 81, 10.45, 4.76, 2.27, 0, 4, 120, '🧀'],
  ['butter', 'Butter', 'Fats & oils', 717, 0.85, 0.06, 81.11, 0, 0.06, 14, '🧈'],
  ['olive oil', 'Olive oil', 'Fats & oils', 884, 0, 0, 100, 0, 0, 14, '🫒'],
  ['almonds', 'Almonds', 'Fats & oils', 579, 21.15, 21.55, 49.93, 12.5, 4.35, 30, '🌰'],
  ['peanut butter', 'Peanut butter', 'Fats & oils', 598, 22.21, 22.31, 51.36, 5, 10.49, 32, '🥜'],
  ['walnuts', 'Walnuts', 'Fats & oils', 654, 15.23, 13.71, 65.21, 6.7, 2.61, 28, '🌰'],

  // Snacks & desserts
  ['chocolate', 'Chocolate', 'Snacks', 546, 4.88, 61.17, 31.28, 7, 47.9, 30, '🍫'],
  ['cookie', 'Cookie', 'Snacks', 492, 5.1, 65.36, 24.72, 2, 32.9, 30, '🍪'],
  ['granola bar', 'Granola bar', 'Snacks', 471, 10.1, 64.4, 19.8, 5.3, 28.57, 40, '🍫'],
  ['popcorn', 'Popcorn', 'Snacks', 387, 12.94, 77.78, 4.54, 14.5, 0.87, 30, '🍿'],
  ['ice cream', 'Ice cream', 'Desserts', 207, 3.5, 23.6, 11, 0.7, 21.22, 100, '🍨'],
  ['donut', 'Donut', 'Desserts', 452, 4.93, 51.33, 25.25, 1.9, 26.65, 70, '🍩'],
  ['cake', 'Cake', 'Desserts', 357, 5.4, 57.2, 12.4, 0.8, 35.49, 90, '🍰'],
  ['croissant', 'Croissant', 'Desserts', 406, 8.2, 45.8, 21, 2.6, 11.26, 60, '🥐'],

  // Fast food
  ['pizza', 'Pizza', 'Fast food', 268, 10.36, 29.02, 12.28, 2.2, 3.57, 125, '🍕'],
  ['hamburger', 'Hamburger', 'Fast food', 297, 16.52, 31.5, 12.01, 1.7, 4.88, 200, '🍔'],
  ['fries', 'French fries', 'Fast food', 312, 3.43, 41.44, 14.73, 3.8, 0.3, 130, '🍟'],
  ['hot dog', 'Hot dog', 'Fast food', 310, 11.7, 2.89, 28, 0, 1.26, 100, '🌭'],
  ['sandwich', 'Sandwich', 'Fast food', 293, 12.82, 33.81, 12.03, 1.9, 8.87, 200, '🥪'],
  ['taco', 'Taco', 'Fast food', 206, 9.25, 20.23, 9.75, 2.9, 1.57, 100, '🌮'],
  ['fried chicken', 'Fried chicken', 'Fast food', 269, 28.56, 3.15, 14.92, 0.1, 0, 150, '🍗'],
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
