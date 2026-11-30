/**
 * Vitamin and mineral reference data.
 *
 * Every row is copied from a named USDA FoodData Central SR Legacy (2018-04)
 * record for that food, per 100 g edible portion, matching the same food the
 * macronutrient table uses. Values are not estimates made for this app.
 *
 * Only foods with a matching SR Legacy record appear here. Dishes composed in
 * `dishes.js` are not in SR Legacy as prepared plates, so they have no row: the
 * interface shows 0% for those nutrients and says the record is missing rather
 * than pretending the dish contains none.
 *
 * Units: `vita` µg RAE, `vitd` µg, `vitk` µg, `folate` µg DFE, `b12` µg,
 * everything else mg or g as listed in MICRO_NUTRIENTS.
 */
export const MICRO_PER100 = {
  'apple': { vita: 3.0, vitc: 4.6, vitd: 0.0, vite: 0.18, vitk: 2.2, b1: 0.02, b2: 0.03, b3: 0.09, b6: 0.04, folate: 3.0, b12: 0.0, calcium: 6.0, iron: 0.12, magnesium: 5.0, potassium: 107.0, sodium: 1.0, zinc: 0.04 },
  'banana': { vita: 3.0, vitc: 8.7, vitd: 0.0, vite: 0.1, vitk: 0.5, b1: 0.03, b2: 0.07, b3: 0.67, b6: 0.37, folate: 20.0, b12: 0.0, calcium: 5.0, iron: 0.26, magnesium: 27.0, potassium: 358.0, sodium: 1.0, zinc: 0.15 },
  'orange': { vita: 11.0, vitc: 53.2, vitd: 0.0, vite: 0.18, vitk: 0.0, b1: 0.09, b2: 0.04, b3: 0.28, b6: 0.06, folate: 30.0, b12: 0.0, calcium: 40.0, iron: 0.1, magnesium: 10.0, potassium: 181.0, sodium: 0.0, zinc: 0.07 },
  'strawberry': { vita: 1.0, vitc: 58.8, vitd: 0.0, vite: 0.29, vitk: 2.2, b1: 0.02, b2: 0.02, b3: 0.39, b6: 0.05, folate: 24.0, b12: 0.0, calcium: 16.0, iron: 0.41, magnesium: 13.0, potassium: 153.0, sodium: 1.0, zinc: 0.14 },
  'blueberry': { vita: 3.0, vitc: 9.7, vitd: 0.0, vite: 0.57, vitk: 19.3, b1: 0.04, b2: 0.04, b3: 0.42, b6: 0.05, folate: 6.0, b12: 0.0, calcium: 6.0, iron: 0.28, magnesium: 6.0, potassium: 77.0, sodium: 1.0, zinc: 0.16 },
  'grapes': { vita: 3.0, vitc: 3.2, vitd: 0.0, vite: 0.19, vitk: 14.6, b1: 0.07, b2: 0.07, b3: 0.19, b6: 0.09, folate: 2.0, b12: 0.0, calcium: 10.0, iron: 0.36, magnesium: 7.0, potassium: 191.0, sodium: 2.0, zinc: 0.07 },
  'pineapple': { vita: 3.0, vitc: 47.8, vitd: 0.0, vite: 0.02, vitk: 0.7, b1: 0.08, b2: 0.03, b3: 0.5, b6: 0.11, folate: 18.0, b12: 0.0, calcium: 13.0, iron: 0.29, magnesium: 12.0, potassium: 109.0, sodium: 1.0, zinc: 0.12 },
  'watermelon': { vita: 28.0, vitc: 8.1, vitd: 0.0, vite: 0.05, vitk: 0.1, b1: 0.03, b2: 0.02, b3: 0.18, b6: 0.04, folate: 3.0, b12: 0.0, calcium: 7.0, iron: 0.24, magnesium: 10.0, potassium: 112.0, sodium: 1.0, zinc: 0.1 },
  'avocado': { vita: 7.0, vitc: 10.0, vitd: 0.0, vite: 2.07, vitk: 21.0, b1: 0.07, b2: 0.13, b3: 1.74, b6: 0.26, folate: 81.0, b12: 0.0, calcium: 12.0, iron: 0.55, magnesium: 29.0, potassium: 485.0, sodium: 7.0, zinc: 0.64 },
  'tomato': { vita: 42.0, vitc: 13.7, vitd: 0.0, vite: 0.54, vitk: 7.9, b1: 0.04, b2: 0.02, b3: 0.59, b6: 0.08, folate: 15.0, b12: 0.0, calcium: 10.0, iron: 0.27, magnesium: 11.0, potassium: 237.0, sodium: 5.0, zinc: 0.17 },
  'carrot': { vita: 835.0, vitc: 5.9, vitd: 0.0, vite: 0.66, vitk: 13.2, b1: 0.07, b2: 0.06, b3: 0.98, b6: 0.14, folate: 19.0, b12: 0.0, calcium: 33.0, iron: 0.3, magnesium: 12.0, potassium: 320.0, sodium: 69.0, zinc: 0.24 },
  'broccoli': { vita: 31.0, vitc: 89.2, vitd: 0.0, vite: 0.78, vitk: 101.6, b1: 0.07, b2: 0.12, b3: 0.64, b6: 0.17, folate: 63.0, b12: 0.0, calcium: 47.0, iron: 0.73, magnesium: 21.0, potassium: 316.0, sodium: 33.0, zinc: 0.41 },
  'spinach': { vita: 469.0, vitc: 28.1, vitd: 0.0, vite: 2.03, vitk: 482.9, b1: 0.08, b2: 0.19, b3: 0.72, b6: 0.2, folate: 194.0, b12: 0.0, calcium: 99.0, iron: 2.71, magnesium: 79.0, potassium: 558.0, sodium: 79.0, zinc: 0.53 },
  'lettuce': { vita: 436.0, vitc: 4.0, vitd: 0.0, vite: 0.13, vitk: 102.5, b1: 0.07, b2: 0.07, b3: 0.31, b6: 0.07, folate: 136.0, b12: 0.0, calcium: 33.0, iron: 0.97, magnesium: 14.0, potassium: 247.0, sodium: 8.0, zinc: 0.23 },
  'cucumber': { vita: 5.0, vitc: 2.8, vitd: 0.0, vite: 0.03, vitk: 16.4, b1: 0.03, b2: 0.03, b3: 0.1, b6: 0.04, folate: 7.0, b12: 0.0, calcium: 16.0, iron: 0.28, magnesium: 13.0, potassium: 147.0, sodium: 2.0, zinc: 0.2 },
  'bell pepper': { vita: 18.0, vitc: 80.4, vitd: 0.0, vite: 0.37, vitk: 7.4, b1: 0.06, b2: 0.03, b3: 0.48, b6: 0.22, folate: 10.0, b12: 0.0, calcium: 10.0, iron: 0.34, magnesium: 10.0, potassium: 175.0, sodium: 3.0, zinc: 0.13 },
  'potato': { vita: 0.0, vitc: 19.7, vitd: 0.0, vite: 0.01, vitk: 2.0, b1: 0.08, b2: 0.03, b3: 1.06, b6: 0.3, folate: 15.0, b12: 0.0, calcium: 12.0, iron: 0.81, magnesium: 23.0, potassium: 425.0, sodium: 6.0, zinc: 0.3 },
  'sweet potato': { vita: 709.0, vitc: 2.4, vitd: 0.0, vite: 0.26, vitk: 1.8, b1: 0.08, b2: 0.06, b3: 0.56, b6: 0.21, folate: 11.0, b12: 0.0, calcium: 30.0, iron: 0.61, magnesium: 25.0, potassium: 337.0, sodium: 55.0, zinc: 0.3 },
  'corn': { vita: 13.0, vitc: 5.5, vitd: 0.0, vite: 0.09, vitk: 0.4, b1: 0.09, b2: 0.06, b3: 1.68, b6: 0.14, folate: 23.0, b12: 0.0, calcium: 3.0, iron: 0.45, magnesium: 26.0, potassium: 218.0, sodium: 1.0, zinc: 0.62 },
  'mushroom': { vita: 0.0, vitc: 2.1, vitd: 0.2, vite: 0.01, vitk: 0.0, b1: 0.08, b2: 0.4, b3: 3.61, b6: 0.1, folate: 17.0, b12: 0.04, calcium: 3.0, iron: 0.5, magnesium: 9.0, potassium: 318.0, sodium: 5.0, zinc: 0.52 },
  'rice': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.04, vitk: 0.0, b1: 0.16, b2: 0.01, b3: 1.48, b6: 0.09, folate: 97.0, b12: 0.0, calcium: 10.0, iron: 1.2, magnesium: 12.0, potassium: 35.0, sodium: 382.0, zinc: 0.49 },
  'brown rice': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.17, vitk: 0.2, b1: 0.18, b2: 0.07, b3: 2.56, b6: 0.12, folate: 9.0, b12: 0.0, calcium: 3.0, iron: 0.56, magnesium: 39.0, potassium: 86.0, sodium: 4.0, zinc: 0.71 },
  'pasta': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.06, vitk: 0.0, b1: 0.27, b2: 0.14, b3: 1.69, b6: 0.05, folate: 119.0, b12: 0.0, calcium: 7.0, iron: 1.28, magnesium: 18.0, potassium: 44.0, sodium: 1.0, zinc: 0.51 },
  'bread': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.22, vitk: 0.2, b1: 0.53, b2: 0.24, b3: 4.78, b6: 0.09, folate: 171.0, b12: 0.0, calcium: 144.0, iron: 3.61, magnesium: 23.0, potassium: 126.0, sodium: 490.0, zinc: 0.74 },
  'quinoa': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.63, vitk: 0.0, b1: 0.11, b2: 0.11, b3: 0.41, b6: 0.12, folate: 42.0, b12: 0.0, calcium: 17.0, iron: 1.49, magnesium: 64.0, potassium: 172.0, sodium: 7.0, zinc: 1.09 },
  'oats': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.42, vitk: 2.0, b1: 0.46, b2: 0.15, b3: 1.12, b6: 0.1, folate: 32.0, b12: 0.0, calcium: 52.0, iron: 4.25, magnesium: 138.0, potassium: 362.0, sodium: 6.0, zinc: 3.64 },
  'tortilla': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.86, vitk: 4.2, b1: 0.49, b2: 0.12, b3: 4.19, b6: 0.03, folate: 188.0, b12: 0.0, calcium: 163.0, iron: 3.32, magnesium: 21.0, potassium: 133.0, sodium: 742.0, zinc: 0.57 },
  'noodles': { vita: 6.0, vitc: 0.0, vitd: 0, vite: 0.17, vitk: 0.0, b1: 0.29, b2: 0.14, b3: 2.08, b6: 0.05, folate: 138.0, b12: 0.09, calcium: 12.0, iron: 1.47, magnesium: 21.0, potassium: 38.0, sodium: 165.0, zinc: 0.65 },
  'egg': { vita: 160.0, vitc: 0.0, vitd: 2.0, vite: 1.05, vitk: 0.3, b1: 0.04, b2: 0.46, b3: 0.07, b6: 0.17, folate: 47.0, b12: 0.89, calcium: 56.0, iron: 1.75, magnesium: 12.0, potassium: 138.0, sodium: 142.0, zinc: 1.29 },
  'chicken': { vita: 6.0, vitc: 0.0, vitd: 0.1, vite: 0.27, vitk: 0.3, b1: 0.07, b2: 0.11, b3: 13.71, b6: 0.6, folate: 4.0, b12: 0.34, calcium: 15.0, iron: 1.04, magnesium: 29.0, potassium: 256.0, sodium: 74.0, zinc: 1.0 },
  'beef': { vita: 2.0, vitc: 0.0, vitd: 0.1, vite: 0.1, vitk: 1.6, b1: 0.08, b2: 0.32, b3: 5.8, b6: 0.56, folate: 7.0, b12: 2.32, calcium: 7.0, iron: 2.53, magnesium: 25.0, potassium: 296.0, sodium: 59.0, zinc: 7.0 },
  'salmon': { vita: 69.0, vitc: 3.7, vitd: 13.1, vite: 1.14, vitk: 0.1, b1: 0.34, b2: 0.14, b3: 8.04, b6: 0.65, folate: 34.0, b12: 2.8, calcium: 15.0, iron: 0.34, magnesium: 30.0, potassium: 384.0, sodium: 61.0, zinc: 0.43 },
  'tuna': { vita: 0, vitc: 0.0, vitd: 0, vite: 0, vitk: 0, b1: 0.03, b2: 0.07, b3: 13.28, b6: 0.35, folate: 4.0, b12: 2.99, calcium: 11.0, iron: 1.53, magnesium: 27.0, potassium: 237.0, sodium: 50.0, zinc: 0.77 },
  'shrimp': { vita: 90.0, vitc: 0.0, vitd: 0.1, vite: 2.2, vitk: 0.4, b1: 0.03, b2: 0.02, b3: 2.68, b6: 0.24, folate: 24.0, b12: 1.66, calcium: 91.0, iron: 0.32, magnesium: 37.0, potassium: 170.0, sodium: 947.0, zinc: 1.63 },
  'tofu': { vita: 0, vitc: 0.1, vitd: 0.0, vite: 0.01, vitk: 2.4, b1: 0.08, b2: 0.05, b3: 0.2, b6: 0.05, folate: 15.0, b12: 0.0, calcium: 350.0, iron: 5.36, magnesium: 30.0, potassium: 121.0, sodium: 7.0, zinc: 0.8 },
  'lentils': { vita: 0.0, vitc: 1.5, vitd: 0.0, vite: 0.11, vitk: 1.7, b1: 0.17, b2: 0.07, b3: 1.06, b6: 0.18, folate: 181.0, b12: 0.0, calcium: 19.0, iron: 3.33, magnesium: 36.0, potassium: 369.0, sodium: 2.0, zinc: 1.27 },
  'chickpeas': { vita: 1.0, vitc: 1.3, vitd: 0.0, vite: 0.35, vitk: 4.0, b1: 0.12, b2: 0.06, b3: 0.53, b6: 0.14, folate: 172.0, b12: 0.0, calcium: 49.0, iron: 2.89, magnesium: 48.0, potassium: 291.0, sodium: 7.0, zinc: 1.53 },
  'black beans': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.87, vitk: 3.3, b1: 0.24, b2: 0.06, b3: 0.51, b6: 0.07, folate: 149.0, b12: 0.0, calcium: 27.0, iron: 2.1, magnesium: 70.0, potassium: 355.0, sodium: 1.0, zinc: 1.12 },
  'bacon': { vita: 11.0, vitc: 0.0, vitd: 0, vite: 0.32, vitk: 0.1, b1: 0.35, b2: 0.25, b3: 10.62, b6: 0.31, folate: 2.0, b12: 1.16, calcium: 10.0, iron: 1.49, magnesium: 30.0, potassium: 539.0, sodium: 2193.0, zinc: 3.36 },
  'milk': { vita: 46.0, vitc: 0.0, vitd: 1.3, vite: 0.07, vitk: 0.3, b1: 0.05, b2: 0.17, b3: 0.09, b6: 0.04, folate: 5.0, b12: 0.45, calcium: 113.0, iron: 0.03, magnesium: 10.0, potassium: 132.0, sodium: 43.0, zinc: 0.37 },
  'yogurt': { vita: 27.0, vitc: 0.5, vitd: 0.1, vite: 0.06, vitk: 0.2, b1: 0.03, b2: 0.14, b3: 0.07, b6: 0.03, folate: 7.0, b12: 0.37, calcium: 121.0, iron: 0.05, magnesium: 12.0, potassium: 155.0, sodium: 46.0, zinc: 0.59 },
  'cheddar': { vita: 337.0, vitc: 0.0, vitd: 0.6, vite: 0.71, vitk: 2.4, b1: 0.03, b2: 0.43, b3: 0.06, b6: 0.07, folate: 27.0, b12: 1.1, calcium: 710.0, iron: 0.14, magnesium: 27.0, potassium: 76.0, sodium: 653.0, zinc: 3.64 },
  'cottage cheese': { vita: 68.0, vitc: 0.0, vitd: 0.0, vite: 0.08, vitk: 0.0, b1: 0.02, b2: 0.25, b3: 0.1, b6: 0.06, folate: 8.0, b12: 0.47, calcium: 111.0, iron: 0.13, magnesium: 9.0, potassium: 125.0, sodium: 308.0, zinc: 0.51 },
  'butter': { vita: 684.0, vitc: 0.0, vitd: 0.0, vite: 2.32, vitk: 7.0, b1: 0.01, b2: 0.03, b3: 0.04, b6: 0.0, folate: 3.0, b12: 0.17, calcium: 24.0, iron: 0.02, magnesium: 2.0, potassium: 24.0, sodium: 643.0, zinc: 0.09 },
  'olive oil': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 14.35, vitk: 60.2, b1: 0.0, b2: 0.0, b3: 0.0, b6: 0.0, folate: 0.0, b12: 0.0, calcium: 1.0, iron: 0.56, magnesium: 0.0, potassium: 1.0, sodium: 2.0, zinc: 0.0 },
  'almonds': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 25.63, vitk: 0.0, b1: 0.2, b2: 1.14, b3: 3.62, b6: 0.14, folate: 44.0, b12: 0.0, calcium: 269.0, iron: 3.71, magnesium: 270.0, potassium: 733.0, sodium: 1.0, zinc: 3.12 },
  'peanut butter': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 9.1, vitk: 0.3, b1: 0.15, b2: 0.19, b3: 13.11, b6: 0.44, folate: 87.0, b12: 0.0, calcium: 49.0, iron: 1.74, magnesium: 168.0, potassium: 558.0, sodium: 426.0, zinc: 2.51 },
  'walnuts': { vita: 1.0, vitc: 1.3, vitd: 0.0, vite: 0.7, vitk: 2.7, b1: 0.34, b2: 0.15, b3: 1.12, b6: 0.54, folate: 98.0, b12: 0.0, calcium: 98.0, iron: 2.91, magnesium: 158.0, potassium: 441.0, sodium: 2.0, zinc: 3.09 },
  'chocolate': { vita: 0.0, vitc: 0.0, vitd: 0.0, vite: 0.26, vitk: 5.6, b1: 0.06, b2: 0.09, b3: 0.43, b6: 0.04, folate: 13.0, b12: 0.0, calcium: 32.0, iron: 3.13, magnesium: 115.0, potassium: 365.0, sodium: 11.0, zinc: 1.62 },
  'popcorn': { vita: 10.0, vitc: 0.0, vitd: 0.0, vite: 0.29, vitk: 1.2, b1: 0.1, b2: 0.08, b3: 2.31, b6: 0.16, folate: 31.0, b12: 0.0, calcium: 7.0, iron: 3.19, magnesium: 144.0, potassium: 329.0, sodium: 8.0, zinc: 3.08 },}
