/**
 * Dish nutrition reference table.
 *
 * One row per dish that NutriVision's trained food classifier can recognise.
 * Rows are copied from the USDA FoodData Central record that matches the dish
 * (SR Legacy 2018-04 for prepared foods, FNDDS 2021-2023 for dishes surveyed
 * as eaten), per 100 g. They describe an average version of the dish, not the
 * exact plate in front of the camera — the user can always correct the portion.
 *
 * Twelve dishes have no matching USDA record and keep a hand-written culinary
 * average instead: caprese salad, croque madame, eggs benedict, fish and chips,
 * lobster roll, macarons, ramen, risotto, shrimp and grits, spaghetti
 * bolognese, spaghetti carbonara and spring rolls.
 *
 * Format: [id, name, category, kcal, protein, carbs, fat, fibre, sugar, serving, emoji]
 */
const ROWS = [
  ['apple pie', 'Apple pie', 'Desserts', 237, 1.9, 34, 11, 1.6, 15.65, 130, '🥧'],
  ['baby back ribs', 'BBQ pork ribs', 'Protein', 273, 26.49, 0, 17.71, 0, 0, 200, '🍖'],
  ['baklava', 'Baklava', 'Desserts', 433, 6.6, 37.8, 29.01, 2.7, 12.8, 60, '🍯'],
  ['bibimbap', 'Bibimbap', 'Meals', 81, 5.51, 8.18, 2.92, 0.9, 1.52, 350, '🍲'],
  ['bruschetta', 'Bruschetta', 'Grains', 171, 4.29, 21.32, 7.61, 1.5, 3.34, 120, '🍞'],
  ['caesar salad', 'Caesar salad', 'Vegetable', 76, 4.23, 6.78, 3.57, 1.8, 1.23, 200, '🥗'],
  ['caprese salad', 'Caprese salad', 'Vegetable', 175, 11.0, 3.0, 13.0, 0.5, 2.5, 180, '🥗'],
  ['carrot cake', 'Carrot cake', 'Desserts', 373, 2.49, 51.73, 17.51, 1.1, 38.49, 110, '🍰'],
  ['cheesecake', 'Cheesecake', 'Desserts', 321, 5.5, 25.5, 22.5, 0.4, 21.8, 120, '🍰'],
  ['chicken curry', 'Chicken curry', 'Meals', 106, 6.47, 6.47, 6.45, 1.4, 2.6, 300, '🍛'],
  ['chicken quesadilla', 'Chicken quesadilla', 'Fast food', 294, 15.05, 24.04, 15.25, 1.7, 1.88, 200, '🌮'],
  ['chicken wings', 'Chicken wings', 'Fast food', 321, 26.11, 2.39, 22.16, 0.1, 1, 150, '🍗'],
  ['chocolate cake', 'Chocolate cake', 'Desserts', 371, 5.3, 53.4, 15.1, 1.6, 34, 110, '🍫'],
  ['chocolate mousse', 'Chocolate mousse', 'Desserts', 225, 4.14, 16.07, 16, 0.6, 14.81, 100, '🍮'],
  ['churros', 'Churros', 'Desserts', 419, 6.05, 48.87, 22.21, 2.6, 23.38, 75, '🥨'],
  ['clam chowder', 'Clam chowder', 'Meals', 62, 3.25, 7.54, 2.1, 0.3, 2.66, 300, '🍲'],
  ['club sandwich', 'Club sandwich', 'Fast food', 220, 17.19, 19.87, 8.05, 1.2, 4.68, 220, '🥪'],
  ['crab cakes', 'Crab cakes', 'Protein', 155, 20.21, 0.48, 7.52, 0, 1, 150, '🦀'],
  ['creme brulee', 'Crème brûlée', 'Desserts', 113, 4.06, 17.85, 2.83, 0, 17.86, 120, '🍮'],
  ['croque madame', 'Croque madame', 'Fast food', 285, 15.0, 24.0, 15.0, 1.5, 3.0, 220, '🥪'],
  ['cupcakes', 'Cupcake', 'Desserts', 352, 2.84, 53.6, 14.77, 1, 39.53, 70, '🧁'],
  ['deviled eggs', 'Deviled eggs', 'Protein', 198, 11.52, 1.07, 15.9, 0, 1.07, 60, '🥚'],
  ['dumplings', 'Dumplings', 'Meals', 113, 6.9, 11.07, 4.6, 1.2, 2.3, 180, '🥟'],
  ['edamame', 'Edamame', 'Vegetable', 109, 11.22, 7.61, 4.73, 4.8, 2.48, 100, '🫛'],
  ['eggs benedict', 'Eggs benedict', 'Meals', 250, 12.0, 14.0, 17.0, 1.0, 2.0, 220, '🍳'],
  ['falafel', 'Falafel', 'Protein', 333, 13.31, 31.84, 17.8, 5, 1.5, 120, '🧆'],
  ['filet mignon', 'Filet mignon', 'Protein', 200, 29.04, 0, 8.39, 0, 0, 180, '🥩'],
  ['fish and chips', 'Fish and chips', 'Fast food', 250, 12.0, 25.0, 11.0, 2.0, 0.5, 300, '🍟'],
  ['french onion soup', 'French onion soup', 'Meals', 154, 7.16, 16.24, 6.78, 1, 2.58, 300, '🍲'],
  ['french toast', 'French toast', 'Grains', 273, 10.36, 32.34, 11.38, 1.2, 10.08, 140, '🍞'],
  ['fried calamari', 'Fried calamari', 'Protein', 234, 13.76, 14.06, 13.22, 0.5, 0.2, 150, '🦑'],
  ['fried rice', 'Fried rice', 'Meals', 174, 3.84, 32.5, 3.19, 1.1, 0.62, 250, '🍚'],
  ['frozen yogurt', 'Frozen yoghurt', 'Desserts', 159, 4, 24.2, 5.6, 0, 24, 120, '🍦'],
  ['garlic bread', 'Garlic bread', 'Grains', 350, 8.36, 41.72, 16.61, 2.5, 3.69, 70, '🥖'],
  ['greek salad', 'Greek salad', 'Vegetable', 44, 2.62, 3.84, 2.14, 1.6, 1.34, 220, '🥗'],
  ['grilled cheese sandwich', 'Grilled cheese sandwich', 'Fast food', 331, 10.77, 28.7, 19.3, 1.2, 5.06, 150, '🥪'],
  ['guacamole', 'Guacamole', 'Vegetable', 155, 1.95, 8.45, 14.18, 6.5, 0.72, 80, '🥑'],
  ['gyoza', 'Gyoza', 'Meals', 192, 8.76, 14.05, 11.13, 1.5, 2.92, 150, '🥟'],
  ['hummus', 'Hummus', 'Vegetable', 177, 4.86, 20.12, 8.59, 4, 0.27, 80, '🫘'],
  ['lasagna', 'Lasagna', 'Meals', 135, 7.28, 15.36, 4.92, 1.7, 3.11, 300, '🍲'],
  ['lobster roll', 'Lobster roll', 'Fast food', 240, 13.0, 22.0, 12.0, 1.2, 4.0, 200, '🦞'],
  ['macaroni and cheese', 'Macaroni and cheese', 'Meals', 149, 5.6, 17.28, 6.41, 1.1, 1.53, 280, '🧀'],
  ['macarons', 'Macaron', 'Desserts', 400, 7.0, 55.0, 17.0, 1.0, 45.0, 60, '🍪'],
  ['miso soup', 'Miso soup', 'Meals', 32, 2.5, 2.27, 1.56, 0.4, 0.83, 250, '🍜'],
  ['nachos', 'Nachos', 'Fast food', 343, 4.32, 34.91, 21.5, 3.2, 2.17, 200, '🌮'],
  ['omelette', 'Omelette', 'Protein', 154, 10.57, 0.64, 11.66, 0, 0.31, 180, '🍳'],
  ['onion rings', 'Onion rings', 'Fast food', 276, 4.14, 33.79, 14.3, 2.2, 5.1, 120, '🧅'],
  ['pad thai', 'Pad thai', 'Meals', 154, 8.13, 14.36, 7.5, 1.2, 4.06, 300, '🍜'],
  ['paella', 'Paella', 'Meals', 169, 9.54, 15.77, 7.17, 0.6, 0.67, 350, '🥘'],
  ['pancakes', 'Pancakes', 'Grains', 227, 6.4, 28.3, 9.7, 1, 8, 180, '🥞'],
  ['peking duck', 'Peking duck', 'Protein', 337, 18.99, 0, 28.35, 0, 0, 150, '🦆'],
  ['pho', 'Pho', 'Meals', 89, 6.15, 10.38, 2.26, 0.6, 0.77, 400, '🍜'],
  ['pork chop', 'Pork chop', 'Protein', 255, 26.54, 0, 15.71, 0, 0, 170, '🥩'],
  ['ramen', 'Ramen', 'Meals', 120, 5.5, 16.0, 4.0, 1.0, 0.8, 400, '🍜'],
  ['risotto', 'Risotto', 'Meals', 135, 4.0, 22.0, 4.0, 0.8, 1.0, 300, '🍚'],
  ['sashimi', 'Sashimi', 'Protein', 109, 24.4, 0, 0.49, 0, 0, 120, '🐟'],
  ['scallops', 'Scallops', 'Protein', 126, 14.99, 3.96, 5.14, 0, 0.01, 120, '🐚'],
  ['shrimp and grits', 'Shrimp and grits', 'Meals', 170, 10.0, 14.0, 8.0, 0.6, 1.2, 300, '🍤'],
  ['spaghetti bolognese', 'Spaghetti bolognese', 'Meals', 145, 7.0, 18.0, 4.5, 1.5, 2.5, 300, '🍝'],
  ['spaghetti carbonara', 'Spaghetti carbonara', 'Meals', 190, 9.0, 22.0, 7.5, 1.2, 1.5, 300, '🍝'],
  ['spring rolls', 'Spring rolls', 'Meals', 200, 6.0, 24.0, 9.0, 1.8, 2.0, 140, '🥟'],
  ['sushi', 'Sushi', 'Meals', 94, 2.92, 18.41, 0.67, 1, 2.13, 180, '🍣'],
  ['tiramisu', 'Tiramisu', 'Desserts', 355, 5.99, 29.51, 24.34, 0.6, 18.7, 120, '🍰'],
  ['waffles', 'Waffle', 'Grains', 285, 6.47, 42.98, 9.7, 2.2, 4.91, 150, '🧇'],
]

export const DISH_FOODS = ROWS.map(
  ([id, name, category, kcal, protein, carbs, fat, fiber, sugar, serving, emoji]) => ({
    id,
    name,
    category,
    serving,
    emoji,
    per100: { kcal, protein, carbs, fat, fiber, sugar },
  }),
)
