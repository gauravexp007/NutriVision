/**
 * Reference ingredient composition per dish.
 *
 * The classifier names the dish; it does not segment individual ingredients in
 * the pixels. This table describes what a standard preparation of that dish is
 * made of, so the ingredient list can be shown honestly as recipe composition
 * rather than as a separate detection. Shares are approximate percentages of
 * the edible portion of a typical serving and add up to roughly 100.
 *
 * Format: dish id -> [[ingredient, share %], ...]
 */
export const DISH_INGREDIENTS = {
  'apple pie': [['Apple', 45], ['Wheat flour', 22], ['Butter', 12], ['Sugar', 12], ['Egg', 5], ['Cinnamon', 4]],
  'baby back ribs': [['Pork ribs', 74], ['BBQ sauce', 18], ['Brown sugar', 4], ['Paprika', 2], ['Garlic', 1], ['Vinegar', 1]],
  baklava: [['Phyllo pastry', 34], ['Walnuts', 25], ['Honey', 20], ['Butter', 15], ['Cinnamon', 3], ['Lemon', 3]],
  bibimbap: [['White rice', 45], ['Beef', 15], ['Spinach', 8], ['Bean sprouts', 8], ['Carrot', 7], ['Egg', 8], ['Gochujang', 6], ['Sesame oil', 3]],
  bruschetta: [['Sourdough bread', 55], ['Tomato', 25], ['Olive oil', 8], ['Basil', 5], ['Garlic', 4], ['Balsamic vinegar', 3]],
  'caesar salad': [['Romaine lettuce', 52], ['Croutons', 14], ['Parmesan', 12], ['Olive oil', 10], ['Egg yolk', 5], ['Anchovy', 3], ['Lemon', 4]],
  'caprese salad': [['Mozzarella', 45], ['Tomato', 40], ['Olive oil', 7], ['Basil', 6], ['Sea salt', 2]],
  'carrot cake': [['Wheat flour', 30], ['Carrot', 22], ['Sugar', 18], ['Vegetable oil', 14], ['Egg', 10], ['Walnuts', 6]],
  cheesecake: [['Cream cheese', 44], ['Sugar', 18], ['Biscuit base', 15], ['Egg', 12], ['Butter', 6], ['Sour cream', 5]],
  'chicken curry': [['Chicken', 40], ['Onion', 15], ['Coconut milk', 15], ['Tomato', 12], ['Curry spices', 7], ['Yoghurt', 6], ['Garlic', 3], ['Ginger', 2]],
  'chicken quesadilla': [['Tortilla', 35], ['Chicken', 25], ['Cheddar', 18], ['Bell pepper', 8], ['Onion', 7], ['Salsa', 7]],
  'chicken wings': [['Chicken wings', 84], ['Hot sauce', 8], ['Butter', 5], ['Spice rub', 3]],
  'chocolate cake': [['Wheat flour', 28], ['Sugar', 22], ['Dark chocolate', 15], ['Butter', 12], ['Egg', 12], ['Cocoa', 6], ['Milk', 5]],
  'chocolate mousse': [['Dark chocolate', 35], ['Cream', 30], ['Egg', 18], ['Sugar', 15], ['Butter', 2]],
  churros: [['Wheat flour', 40], ['Water', 20], ['Vegetable oil', 15], ['Sugar', 15], ['Cinnamon', 5], ['Chocolate sauce', 5]],
  'clam chowder': [['Clams', 20], ['Potato', 22], ['Milk', 22], ['Cream', 12], ['Bacon', 10], ['Onion', 8], ['Celery', 6]],
  'club sandwich': [['Bread', 40], ['Turkey', 18], ['Bacon', 10], ['Mayonnaise', 10], ['Lettuce', 8], ['Tomato', 8], ['Egg', 6]],
  'crab cakes': [['Crab meat', 55], ['Breadcrumbs', 18], ['Egg', 10], ['Mayonnaise', 10], ['Celery', 4], ['Mustard', 3]],
  'creme brulee': [['Cream', 55], ['Egg yolk', 20], ['Sugar', 20], ['Vanilla', 5]],
  'croque madame': [['Bread', 32], ['Ham', 22], ['Gruyere', 20], ['Butter', 10], ['Milk', 8], ['Egg', 8]],
  cupcakes: [['Wheat flour', 28], ['Sugar', 24], ['Butter', 18], ['Egg', 12], ['Milk', 8], ['Frosting', 8], ['Vanilla', 2]],
  'deviled eggs': [['Egg', 78], ['Mayonnaise', 14], ['Mustard', 4], ['Paprika', 2], ['Chives', 2]],
  donut: [['Wheat flour', 38], ['Sugar', 20], ['Vegetable oil', 18], ['Milk', 8], ['Egg', 6], ['Butter', 6], ['Yeast', 4]],
  dumplings: [['Wheat flour', 40], ['Pork', 22], ['Cabbage', 15], ['Spring onion', 8], ['Soy sauce', 6], ['Sesame oil', 5], ['Ginger', 4]],
  edamame: [['Edamame beans', 92], ['Sea salt', 4], ['Sesame', 4]],
  'eggs benedict': [['English muffin', 30], ['Egg', 25], ['Butter', 18], ['Ham', 15], ['Lemon', 6], ['Vinegar', 3], ['Chives', 3]],
  falafel: [['Chickpeas', 55], ['Onion', 12], ['Vegetable oil', 12], ['Wheat flour', 10], ['Parsley', 5], ['Garlic', 3], ['Cumin', 3]],
  'filet mignon': [['Beef steak', 92], ['Butter', 4], ['Sea salt', 2], ['Black pepper', 2]],
  'fish and chips': [['White fish', 40], ['Potato', 38], ['Wheat flour', 8], ['Vegetable oil', 8], ['Peas', 6]],
  'french onion soup': [['Onion', 40], ['Beef stock', 38], ['Gruyere', 11], ['Butter', 5], ['Bread', 4], ['Thyme', 2]],
  'french toast': [['Bread', 45], ['Egg', 22], ['Milk', 20], ['Sugar', 6], ['Butter', 4], ['Cinnamon', 3]],
  'fried calamari': [['Squid', 65], ['Wheat flour', 15], ['Vegetable oil', 12], ['Lemon', 5], ['Parsley', 3]],
  'fried rice': [['White rice', 60], ['Egg', 12], ['Peas', 7], ['Carrot', 6], ['Spring onion', 5], ['Soy sauce', 5], ['Vegetable oil', 5]],
  fries: [['Potato', 78], ['Vegetable oil', 18], ['Sea salt', 4]],
  'frozen yogurt': [['Yoghurt', 68], ['Sugar', 16], ['Milk', 10], ['Fruit', 6]],
  'garlic bread': [['Bread', 65], ['Butter', 20], ['Garlic', 8], ['Parsley', 4], ['Parmesan', 3]],
  'greek salad': [['Cucumber', 30], ['Tomato', 28], ['Feta', 18], ['Olive oil', 10], ['Red onion', 7], ['Olives', 5], ['Oregano', 2]],
  'grilled cheese sandwich': [['Bread', 45], ['Cheddar', 35], ['Butter', 14], ['Mustard', 6]],
  guacamole: [['Avocado', 80], ['Onion', 7], ['Tomato', 6], ['Lime', 3], ['Coriander', 3], ['Chilli', 1]],
  gyoza: [['Wheat flour', 38], ['Pork', 25], ['Cabbage', 18], ['Spring onion', 8], ['Soy sauce', 6], ['Garlic', 3], ['Sesame oil', 2]],
  hamburger: [['Beef patty', 44], ['Bun', 28], ['Cheddar', 10], ['Lettuce', 5], ['Tomato', 5], ['Onion', 4], ['Sauce', 4]],
  'hot dog': [['Sausage', 40], ['Bun', 32], ['Mustard', 10], ['Ketchup', 10], ['Onion', 8]],
  hummus: [['Chickpeas', 60], ['Tahini', 20], ['Olive oil', 10], ['Lemon', 6], ['Garlic', 3], ['Cumin', 1]],
  'ice cream': [['Milk', 40], ['Cream', 30], ['Sugar', 22], ['Egg yolk', 5], ['Vanilla', 3]],
  lasagna: [['Pasta sheets', 28], ['Beef', 24], ['Tomato', 20], ['Bechamel', 15], ['Mozzarella', 8], ['Parmesan', 3], ['Herbs', 2]],
  'lobster roll': [['Lobster', 40], ['Bun', 32], ['Mayonnaise', 16], ['Celery', 6], ['Butter', 4], ['Lemon', 2]],
  'macaroni and cheese': [['Macaroni', 45], ['Cheddar', 28], ['Milk', 15], ['Butter', 7], ['Wheat flour', 4], ['Mustard', 1]],
  macarons: [['Almond flour', 30], ['Sugar', 30], ['Egg white', 18], ['Cream', 12], ['Butter', 8], ['Food colouring', 2]],
  'miso soup': [['Dashi stock', 82], ['Miso paste', 10], ['Tofu', 5], ['Seaweed', 2], ['Spring onion', 1]],
  nachos: [['Tortilla chips', 45], ['Cheddar', 22], ['Salsa', 15], ['Sour cream', 10], ['Jalapeno', 5], ['Black beans', 3]],
  omelette: [['Egg', 75], ['Milk', 8], ['Butter', 8], ['Cheese', 6], ['Herbs', 3]],
  'onion rings': [['Onion', 50], ['Wheat flour', 20], ['Vegetable oil', 18], ['Milk', 8], ['Breadcrumbs', 4]],
  'pad thai': [['Rice noodles', 40], ['Shrimp', 15], ['Egg', 10], ['Tamarind sauce', 9], ['Tofu', 8], ['Bean sprouts', 8], ['Peanuts', 6], ['Lime', 4]],
  paella: [['Rice', 45], ['Chicken', 15], ['Prawns', 12], ['Tomato', 8], ['Mussels', 8], ['Olive oil', 6], ['Peas', 5], ['Saffron', 1]],
  pancakes: [['Wheat flour', 35], ['Milk', 30], ['Egg', 15], ['Sugar', 8], ['Butter', 7], ['Baking powder', 5]],
  'peking duck': [['Duck', 74], ['Cucumber', 8], ['Spring onion', 7], ['Pancakes', 5], ['Hoisin sauce', 6]],
  pho: [['Broth', 35], ['Rice noodles', 30], ['Beef', 20], ['Herbs', 6], ['Bean sprouts', 5], ['Onion', 3], ['Chilli', 1]],
  pizza: [['Pizza dough', 45], ['Mozzarella', 22], ['Tomato sauce', 20], ['Olive oil', 6], ['Basil', 4], ['Oregano', 3]],
  'pork chop': [['Pork', 88], ['Olive oil', 5], ['Garlic', 3], ['Herbs', 2], ['Sea salt', 2]],
  ramen: [['Broth', 40], ['Wheat noodles', 35], ['Pork', 12], ['Egg', 6], ['Spring onion', 4], ['Nori', 2], ['Bamboo shoots', 1]],
  risotto: [['Arborio rice', 40], ['Stock', 35], ['Parmesan', 10], ['Butter', 8], ['Onion', 5], ['White wine', 2]],
  sashimi: [['Raw fish', 92], ['Soy sauce', 5], ['Wasabi', 2], ['Pickled ginger', 1]],
  scallops: [['Scallops', 88], ['Butter', 6], ['Garlic', 3], ['Lemon', 3]],
  'shrimp and grits': [['Grits', 35], ['Shrimp', 28], ['Milk', 12], ['Butter', 10], ['Bacon', 8], ['Cheddar', 5], ['Spring onion', 2]],
  'spaghetti bolognese': [['Spaghetti', 40], ['Beef', 25], ['Tomato', 22], ['Onion', 6], ['Olive oil', 4], ['Herbs', 3]],
  'spaghetti carbonara': [['Spaghetti', 46], ['Egg', 16], ['Guanciale', 15], ['Parmesan', 12], ['Black pepper', 3], ['Olive oil', 8]],
  'spring rolls': [['Wheat wrapper', 30], ['Cabbage', 22], ['Carrot', 15], ['Bean sprouts', 12], ['Vegetable oil', 10], ['Soy sauce', 6], ['Garlic', 5]],
  sushi: [['Sushi rice', 55], ['Raw fish', 25], ['Nori', 8], ['Rice vinegar', 5], ['Sugar', 4], ['Wasabi', 3]],
  taco: [['Corn tortilla', 35], ['Beef', 25], ['Cheese', 12], ['Lettuce', 10], ['Tomato', 8], ['Salsa', 6], ['Sour cream', 4]],
  tiramisu: [['Mascarpone', 35], ['Sponge', 20], ['Coffee', 18], ['Cream', 12], ['Sugar', 8], ['Cocoa', 5], ['Liqueur', 2]],
  waffles: [['Wheat flour', 35], ['Milk', 28], ['Butter', 12], ['Egg', 10], ['Sugar', 8], ['Baking powder', 4], ['Vanilla', 3]],
  beef: [['Beef', 94], ['Olive oil', 3], ['Sea salt', 2], ['Black pepper', 1]],
  salmon: [['Salmon', 94], ['Olive oil', 3], ['Lemon', 2], ['Herbs', 1]],
  sandwich: [['Bread', 45], ['Ham', 18], ['Cheese', 14], ['Lettuce', 8], ['Tomato', 8], ['Mayonnaise', 7]],
  cake: [['Sponge cake', 60], ['Cream', 22], ['Sugar', 12], ['Fruit', 6]],
  'carrot': [['Carrot', 100]],
  'apple': [['Apple', 100]],
  'banana': [['Banana', 100]],
  'orange': [['Orange', 100]],
  'broccoli': [['Broccoli', 100]],
}

/**
 * Words that make the ingredient list read like a menu rather than a database.
 * Used only for presentation.
 */
export const INGREDIENT_SOURCE_NOTE =
  'Ingredient lists come from the standard preparation of the recognised dish, not from pixel-level segmentation. Treat them as the recipe behind the name.'
