/* Grocery Menu items: main category > subcategory > items.
   Items and subcategories are sorted alphabetically when shown ("Other" always last). */
export const MENU = {
  'Produce': {
    'Fruit': ['Apples','Apricots','Avocados','Bananas','Blackberries','Blueberries','Cantaloupe','Cherries','Clementines','Cranberries','Grapefruit','Grapes','Honeydew','Kiwi','Lemons','Limes','Mangoes','Nectarines','Oranges','Papayas','Peaches','Pears','Pineapple','Plums','Pomegranates','Raspberries','Strawberries','Tangerines','Watermelon'],
    'Vegetables': ['Artichokes','Arugula','Asparagus','Beets','Bell peppers','Bok choy','Broccoli','Brussels sprouts','Butternut squash','Cabbage','Carrots','Cauliflower','Celery','Collard greens','Corn on the cob','Cucumbers','Eggplant','Fennel','Green beans','Green onions','Jalapenos','Kale','Leeks','Lettuce','Mushrooms','Okra','Onions','Parsnips','Peas','Potatoes','Pumpkin','Radishes','Red onions','Rutabaga','Shallots','Spaghetti squash','Spinach','Sweet potatoes','Tomatoes','Turnips','Yams','Yellow squash','Zucchini'],
    'Herbs and aromatics': ['Basil','Cilantro','Dill','Garlic','Ginger','Mint','Oregano','Parsley','Rosemary','Sage','Thyme']
  },
  'Dairy': {
    'Milk and cream': ['2% milk','Almond milk','Buttermilk','Half and half','Heavy cream','Oat milk','Skim milk','Soy milk','Whipped cream','Whole milk'],
    'Cheese': ['Cheddar cheese','Cottage cheese','Cream cheese','Feta cheese','Mozzarella cheese','Parmesan cheese','Provolone cheese','Ricotta cheese','Shredded cheese','String cheese','Swiss cheese'],
    'Yogurt and sour cream': ['Greek yogurt','Sour cream','Yogurt'],
    'Butter and spreads': ['Butter','Margarine'],
    'Eggs': ['Egg whites','Eggs']
  },
  'Meat and fish': {
    'Beef': ['Beef roast','Brisket','Flank steak','Ground beef','Ribeye steak','Sirloin steak'],
    'Chicken': ['Chicken breasts','Chicken drumsticks','Chicken thighs','Chicken wings','Ground chicken','Whole chicken'],
    'Pork': ['Bacon','Ground pork','Ham','Pork chops','Pork loin','Pork ribs','Pork shoulder','Sausage','Smoked sausage'],
    'Turkey, duck and lamb': ['Duck','Ground turkey','Lamb chops','Turkey breast'],
    'Seafood': ['Clams','Cod','Crab','Lobster','Mussels','Oysters','Salmon','Scallops','Shrimp','Tilapia','Tuna steaks']
  },
  'Deli': {
    'Sliced meats': ['Bologna','Deli chicken','Deli ham','Deli turkey','Pastrami','Roast beef','Salami'],
    'Prepared foods': ['Coleslaw','Hummus','Potato salad','Prepared salads','Rotisserie chicken'],
    'Cheese': ['Sliced cheese'],
    'Olives and pickles': ['Olives','Pickles']
  },
  'Bakery': {
    'Bread': ['Baguette','Bread','Ciabatta','Pita bread','Sourdough bread','Tortillas','Wheat bread'],
    'Buns and rolls': ['Bagels','Brioche buns','English muffins','Hamburger buns','Hot dog buns','Rolls'],
    'Sweets and pastries': ['Birthday cake','Cake','Cookies','Croissants','Cupcakes','Donuts','Muffins','Pie']
  },
  'Frozen': {
    'Fruit and vegetables': ['Frozen berries','Frozen broccoli','Frozen corn','Frozen fruit','Frozen peas','Frozen vegetables'],
    'Meals and entrees': ['Frozen dinners','Frozen fish sticks','Frozen pizza','Frozen shrimp','Frozen waffles'],
    'Potatoes': ['French fries','Tater tots'],
    'Desserts and ice': ['Ice cream','Ice cubes','Popsicles']
  },
  'Canned goods': {
    'Beans and legumes': ['Baked beans','Black beans','Black-eyed peas','Butter beans','Cannellini beans','Chickpeas (garbanzo beans)','Fava beans','Great northern beans','Kidney beans','Lentils','Lima beans','Navy beans','Northern beans','Pinto beans','Pork and beans','Red beans','Refried beans','Split peas'],
    'Fruit': ['Applesauce','Apricots','Cherries','Cranberry sauce','Fruit cocktail','Mandarin oranges','Peaches','Pears','Pineapple','Pie filling'],
    'Vegetables': ['Artichoke hearts','Asparagus','Bamboo shoots','Beets','Carrots','Collard greens','Corn','Cream-style corn','Green beans','Green chiles','Hearts of palm','Hominy','Jalapenos','Mixed vegetables','Mushrooms','Mustard greens','Okra','Peas','Pumpkin puree','Sauerkraut','Spinach','Sweet potatoes','Turnip greens','Water chestnuts','White potatoes'],
    'Tomatoes': ['Crushed tomatoes','Diced tomatoes','Diced tomatoes with green chiles','Pasta sauce','Pizza sauce','Stewed tomatoes','Tomato paste','Tomato sauce','Whole peeled tomatoes'],
    'Soups and broths': ['Beef broth','Bone broth','Chicken broth','Chicken noodle soup','Chili','Cream of celery soup','Cream of chicken soup','Cream of mushroom soup','Tomato soup','Vegetable broth','Vegetable soup'],
    'Meat and fish': ['Anchovies','Chicken','Clams','Corned beef','Crab meat','Ham','Mackerel','Oysters','Salmon','Sardines','Spam','Tuna','Vienna sausages'],
    'Other': ['Capers','Coconut milk','Evaporated milk','Olives','Pickled beets','Pimentos','Sweetened condensed milk']
  },
  'Pantry': {
    'Pasta and noodles': ['Macaroni','Noodles','Pasta','Ramen','Spaghetti'],
    'Rice and grains': ['Brown rice','Cornmeal','Couscous','Grits','Lentils','Oats','Quinoa','Rice'],
    'Breakfast': ['Cereal','Oatmeal','Pancake mix'],
    'Oils and shortening': ['Olive oil','Vegetable oil','Vegetable shortening'],
    'Other': ['Breadcrumbs','Peanut butter']
  },
  'Spices and baking': {
    'Baking': ['Baking powder','Baking soda','Chocolate chips','Cocoa powder','Cornstarch','Flour','Vanilla extract','Yeast'],
    'Sugar and sweeteners': ['Brown sugar','Confectioners sugar','Honey','Maple syrup','Molasses','Sugar'],
    'Spices and seasonings': ['Black pepper','Chili powder','Cinnamon','Cumin','Garlic powder','Italian seasoning','Nutmeg','Onion powder','Paprika','Red pepper flakes','Salt']
  },
  'Condiments and sauces': {
    'Condiments': ['Jam','Jelly','Ketchup','Mayonnaise','Mustard','Pickle relish'],
    'Sauces': ['Barbecue sauce','Hot sauce','Salsa','Soy sauce','Steak sauce','Worcestershire sauce'],
    'Dressings and vinegar': ['Ranch dressing','Salad dressing','Syrup','Vinegar']
  },
  'Snacks': {
    'Chips and crackers': ['Cheese crackers','Chips','Crackers','Popcorn','Pretzels','Tortilla chips'],
    'Sweet snacks': ['Candy','Chocolate','Cookies (packaged)','Granola bars'],
    'Nuts and dried fruit': ['Nuts','Peanuts','Raisins','Trail mix']
  },
  'Beverages': {
    'Coffee and tea': ['Coffee (ground)','Iced tea','Tea bags'],
    'Juice': ['Apple juice','Juice','Lemonade','Orange juice'],
    'Soda and water': ['Bottled water','Ginger ale','Soda','Sparkling water'],
    'Energy and sports drinks': ['Energy drinks','Sports drinks']
  }
};

const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
const subSort = (a, b) => (a === 'Other') - (b === 'Other') || byName(a, b);

/* [[category, [[subcategory, [items...]], ...]], ...] with everything alphabetized */
export function sortedMenu() {
  return Object.keys(MENU).sort(byName).map(cat => [
    cat,
    Object.keys(MENU[cat]).sort(subSort).map(sub => [sub, MENU[cat][sub].slice().sort(byName)])
  ]);
}
export const CATEGORY_ORDER = Object.keys(MENU).sort(byName);
