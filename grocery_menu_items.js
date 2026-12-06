/* Grocery Menu items: main category > subfolder > items.
   An item is only its type: the folder it sits in already names the food (Bread > White, Cheese > Cheddar).
   Items and subfolders are sorted alphabetically when shown ("Other" always last). */
export const MENU = {
  'Produce': {
    'Fruit': ['Apples','Apricots','Avocados','Bananas','Blackberries','Blood oranges','Blueberries','Cantaloupe','Cherries','Clementines','Coconut','Cranberries','Dates','Dragon','Figs','Grapefruit','Grapes','Guava','Honeydew','Kiwi','Lemons','Limes','Lychee','Mangoes','Nectarines','Oranges','Papayas','Passion','Peaches','Pears','Persimmons','Pineapple','Plums','Pomegranates','Raspberries','Strawberries','Tangerines','Watermelon'],
    'Vegetables': ['Acorn squash','Artichokes','Arugula','Asparagus','Bean sprouts','Beets','Bell peppers','Bok choy','Broccoli','Brussels sprouts','Butternut squash','Cabbage','Carrots','Cauliflower','Celery','Celery root','Chard','Cherry tomatoes','Collard greens','Corn on the cob','Cucumbers','Eggplant','Fennel','Green beans','Green onions','Jalapenos','Kale','Kohlrabi','Leeks','Lettuce','Mushrooms','Okra','Onions','Parsnips','Peas','Potatoes','Pumpkin','Radishes','Red onions','Romaine lettuce','Rutabaga','Shallots','Snow peas','Spaghetti squash','Spinach','Sweet potatoes','Tomatoes','Turnips','Yams','Yellow onions','Yellow squash','Zucchini'],
    'Herbs and aromatics': ['Basil','Bay leaves','Chives','Cilantro','Dill','Garlic','Ginger','Lemongrass','Marjoram','Mint','Oregano','Parsley','Rosemary','Sage','Scallions','Tarragon','Thyme'],
    'Salad and greens': ['Baby spinach','Coleslaw mix','Iceberg lettuce','Mixed','Kits','Spring mix']
  },
  'Dairy': {
    'Milk and cream': ['2%','Almond','Buttermilk','Chocolate','Coconut (carton)','Creamer','Eggnog','Evaporated','Half and half','Heavy','Lactose-free','Oat','Skim','Soy','Whipped','Whole'],
    'Cheese': ['American','Blue','Brie','Cheddar','Slices','Colby jack','Cottage','Cream','Feta','Goat','Gouda','Gruyere','Havarti','Mascarpone','Monterey jack','Mozzarella','Parmesan (grated)','Parmesan','Pepper jack','Provolone','Ricotta','Shredded cheddar','Shredded','Shredded mozzarella','String','Swiss'],
    'Yogurt and sour cream': ['Creme fraiche','Drinkable','Greek','Kefir','Plain','Sour cream','Vanilla','Cups'],
    'Butter and spreads': ['Ghee','Margarine','Plant-based','Salted','Unsalted','Whipped'],
    'Eggs': ['Brown','Substitute','Whites','Large','Liquid whites','Organic']
  },
  'Meat and fish': {
    'Beef': ['Ribs','Roast','Stew meat','Tenderloin','Brisket','Chuck roast','Corned','Cube steak','Filet mignon','Flank steak','Ground','Ground chuck','Oxtail','Ribeye steak','Short ribs','Sirloin steak','Skirt steak','T-bone steak','Tri-tip'],
    'Chicken': ['Boneless skinless breasts','Breasts','Drumsticks','Legs','Liver','Sausage','Tenders','Thighs','Wings','Cornish hens','Ground','Rotisserie','Whole'],
    'Pork': ['Bacon','Bratwurst','Breakfast sausage','Canadian bacon','Chorizo','Ground','Ham','Ham steak','Hot dogs','Italian sausage','Kielbasa','Pancetta','Belly','Chops','Loin','Ribs','Shoulder','Steaks','Tenderloin','Prosciutto','Sausage','Smoked sausage','Spare ribs'],
    'Turkey, duck and lamb': ['Duck breast','Ground duck','Ground lamb','Ground turkey','Chops','Leg','Shanks','Rack','Bacon','Turkey breast','Legs','Sausage','Wings','Whole'],
    'Seafood': ['Calamari','Catfish','Clams','Cod','Crab','Crab legs','Crawfish','Flounder','Haddock','Halibut','Lobster','Mahi mahi','Mussels','Orange roughy','Oysters','Red snapper','Salmon','Salmon fillets','Scallops','Sea bass','Shrimp','Smoked salmon','Swordfish','Tilapia','Trout','Tuna','Tuna steaks','Whitefish']
  },
  'Deli': {
    'Sliced meats': ['Bologna','Capicola','Corned beef','Chicken','Ham','Turkey','Genoa salami','Hard salami','Honey ham','Liverwurst','Mortadella','Oven roasted turkey','Pastrami','Pepperoni','Roast beef','Salami','Smoked turkey'],
    'Prepared foods': ['Chicken salad','Coleslaw','Sandwiches','Egg salad','Fried chicken','Guacamole','Hummus','Macaroni salad','Meatballs','Pasta salad','Potato salad','Salads','Rotisserie chicken','Sushi'],
    'Cheese': ['American','Cheddar','Havarti','Mozzarella','Muenster','Pepper jack','Provolone','Sliced','Swiss'],
    'Olives and pickles': ['Banana peppers','Black','Dill','Giardiniera','Green','Kalamata','Marinated artichokes','Pickled peppers','Pickled vegetables','Roasted peppers']
  },
  'Bakery': {
    'Bread': ['Baguette','Ciabatta','Cinnamon','Cornbread','Flatbread','Focaccia','French','Garlic','Italian','Multigrain','Naan','Pita','Pumpernickel','Raisin','Rye','Sourdough','Texas toast','Tortillas','Wheat','White','Whole grain'],
    'Buns and rolls': ['Bagels','Biscuits','Brioche','Crescent','Croissant','Dinner','English muffins','Hamburger','Hawaiian','Hot dog','Kaiser','Pretzel','Sandwich','Slider','Sub'],
    'Sweets and pastries': ['Apple pie','Banana bread','Birthday cake','Brownies','Cake','Cake slices','Cheesecake','Cinnamon rolls','Cookies','Croissants','Cupcakes','Danishes','Donuts','Eclairs','Fruit tarts','Layer cake','Muffins','Pie','Pound cake','Scones','Turnovers']
  },
  'Frozen': {
    'Fruit and vegetables': ['Berries','Blueberries','Broccoli','Brussels sprouts','Carrots','Cauliflower','Cherries','Collard greens','Corn','Green beans','Mangoes','Mixed','Okra','Peaches','Peas','Pineapple','Spinach','Stir-fry','Strawberries'],
    'Meals and entrees': ['Biscuits','Breakfast sandwiches','Burritos','Chicken nuggets','Chicken patties','Dinners','Dumplings','Egg rolls','Fish sticks','French toast','Garlic bread','Lasagna','Mac and cheese','Meatballs','Pancakes','Pierogies','Pizza','Pot pies','Ravioli','Shrimp','Tamales','Waffles'],
    'Potatoes': ['French fries','Crinkle fries','Curly fries','Hash browns','Mashed potatoes','Onion rings','Potato skins','Potato wedges','Sweet potato fries','Waffle fries','Tater tots'],
    'Desserts and ice': ['Cake','Cookie dough','Pie crust','Pies','Yogurt','Gelato','Ice cream','Ice cream bars','Ice cream cones','Ice cream sandwiches','Ice cubes','Popsicles','Sherbet','Sorbet','Whipped topping'],
    'Meat and fish': ['Bacon','Burgers','Chicken breasts','Cod','Crab','Ground beef','Salmon','Sausage','Scallops','Shrimp (raw)','Tilapia','Turkey'],
    'Bread and dough': ['Phyllo','Pie shells','Pizza','Puff pastry','Rolls']
  },
  'Canned goods': {
    'Beans and legumes': ['Baked','Black','Black soybeans','Black-eyed peas','Butter','Cannellini','Chickpeas (garbanzo)','Fava','Garbanzo','Great northern','Green lentils','Kidney','Lentils','Lima','Mung','Navy','Northern','Pigeon peas','Pinto','Pork','Red','Refried','Split peas','Three bean salad','Vegetarian baked','White','Yellow eyed peas'],
    'Fruit': ['Applesauce','Apricots','Cherries','Cranberries','Cranberry sauce','Cocktail','Grapefruit','Lychee','Mandarin oranges','Mango','Mixed','Peaches','Pears','Pie filling','Pineapple','Plums','Tropical'],
    'Vegetables': ['Artichoke hearts','Asparagus','Baby corn','Bamboo shoots','Beets','Black olives','Cabbage','Carrots','Collard greens','Corn','Cream-style corn','Creamed spinach','Green beans','Green chiles','Hearts of palm','Hominy','Jalapenos','Kale','Mixed','Mushrooms','Mustard greens','Okra','Peas','Pickled jalapenos','Pumpkin','Pumpkin puree','Red cabbage','Roasted red peppers','Sauerkraut','Sliced carrots','Spinach','Sweet potatoes','Tomatillos','Turnip greens','Water chestnuts','White potatoes','Whole kernel corn','Yams'],
    'Tomatoes': ['Crushed','Diced','Diced with green chiles','Pasta sauce','Pizza sauce','Rotel','Stewed','Paste','Sauce','Whole peeled'],
    'Soups and broths': ['Beef','Beef stew','Beef stock','Black bean','Bone','Bouillon cubes','Cheddar cheese','Chicken and rice','Chicken','Chicken gumbo','Chicken noodle','Chicken stock','Chili','Clam chowder','Cream of broccoli','Cream of celery','Cream of chicken','Cream of mushroom','Cream of potato','French onion','Lentil','Minestrone','Pea','Tomato','Turkey','Vegetable broth','Vegetable soup','Vegetable stock'],
    'Meat and fish': ['Albacore tuna','Anchovies','Beef chili','Boneless chicken breast','Chicken','Chicken spread','Chunk light tuna','Clams','Corned beef','Corned beef hash','Crab meat','Crawfish','Deviled ham','Ham','Herring','Mackerel','Oysters','Pink salmon','Potted meat','Roast beef','Roast beef hash','Salmon','Sardines','Smoked oysters','Smoked salmon','Spam','Tuna','Turkey','Vienna sausages'],
    'Other': ['Capers','Chili sauce','Chipotle peppers in adobo','Coconut cream','Coconut milk','Cranberry juice','Enchilada sauce','Evaporated milk','Gravy','Jalapeno slices','Olives','Pickled beets','Pimentos','Pumpkin pie filling','Sweetened condensed milk','Tomato juice']
  },
  'Pantry': {
    'Pasta and noodles': ['Angel hair','Bowtie','Chow mein','Egg','Elbow macaroni','Fettuccine','Gnocchi','Lasagna','Linguine','Macaroni','Orzo','Penne','Ramen','Rice','Rigatoni','Rotini','Shells','Soba','Spaghetti','Tortellini (dried)','Udon','Vermicelli','Ziti'],
    'Rice and grains': ['Arborio','Barley','Basmati','Brown','Bulgur','Cornmeal','Couscous','Cream of wheat','Farro','Grits','Instant','Jasmine','Lentils','Long grain','Millet','Oats','Polenta','Quick oats','Quinoa','Mix','Rolled oats','Steel cut oats','Stuffing mix','Wheat berries','White','Wild'],
    'Breakfast': ['Bran flakes','Bars','Cereal','Cornflakes','Frosted cereal','Granola','Grits (instant)','Honey nut cereal','Instant oatmeal','Muesli','Oatmeal','Pancake mix','Pancake syrup','Rice cereal','Toaster pastries','Waffle mix'],
    'Oils and shortening': ['Avocado','Canola','Coconut','Cooking spray','Corn','Extra virgin olive','Grapeseed','Lard','Light olive','Olive','Peanut','Sesame','Sunflower','Vegetable oil','Vegetable shortening'],
    'Other': ['Bouillon','Breadcrumbs','Chili seasoning mix','Croutons','Dried fruit','Dry milk','Dry soup mix','Evaporated milk','Gravy mix','Instant mashed potatoes','Instant potatoes','Jello','Macaroni and cheese boxed','Marshmallows','Peanut butter','Popcorn kernels','Pudding','Ranch seasoning mix','Seasoning packets','Taco seasoning','Taco shells'],
    'Nut butters and spreads': ['Almond','Chocolate hazelnut','Cookie','Honey','Jam','Jelly','Marshmallow creme','Peanut','Sunflower seed','Tahini'],
    'Baking mixes': ['Biscuit','Bread','Brownie','Cake','Cookie','Cornbread','Frosting','Gelatin','Muffin','Pie crust','Pizza crust','Pudding'],
    'Dried beans and lentils': ['Black','Black-eyed peas','Chickpeas','Great northern','Kidney','Lima','Navy','Pinto','Red','Split peas']
  },
  'Spices and baking': {
    'Baking': ['All-purpose flour','Almond extract','Almonds','Chocolate','Powder','Soda','Bread flour','Butterscotch chips','Cake flour','Chocolate chips','Cocoa','Cocoa powder','Coconut flakes','Corn syrup','Cornmeal','Cornstarch','Cream of tartar','Flour','Food coloring','Gelatin','Pastry flour','Pecans','Pie crust','Powdered sugar','Raisins','Self-rising flour','Semi-sweet chocolate chips','Shortening','Slivered almonds','Sprinkles','Unsweetened chocolate','Vanilla extract','Walnuts','White chocolate chips','Whole wheat flour','Yeast'],
    'Sugar and sweeteners': ['Agave','Brown','Confectioners','Corn syrup','Dark brown','Granulated','Honey','Light brown','Maple syrup','Molasses','Powdered','Raw','Splenda','Stevia','Turbinado'],
    'Spices and seasonings': ['Adobo','Allspice','Basil (dried)','Bay leaves','Black pepper','Cajun','Cardamom','Cayenne pepper','Celery salt','Chili flakes','Chili powder','Cinnamon','Cinnamon sticks','Cloves','Coriander','Cumin','Curry powder','Dill weed','Everything bagel','Fennel seed','Five spice powder','Garam masala','Garlic powder','Garlic salt','Ginger (ground)','Ground cinnamon','Ground mustard','Ground nutmeg','Italian herbs','Italian','Kosher salt','Lemon pepper','Mustard powder','Nutmeg','Old Bay','Onion flakes','Onion powder','Oregano (dried)','Paprika','Parsley (dried)','Pepper (whole peppercorns)','Poultry','Pumpkin pie spice','Red pepper flakes','Rosemary (dried)','Saffron','Sage (dried)','Salt','Sea salt','Seasoned salt','Smoked paprika','Steak','Sumac','Taco','Tarragon (dried)','Thyme (dried)','Turmeric','Vanilla beans','White pepper','Zaatar']
  },
  'Condiments and sauces': {
    'Condiments': ['Brown mustard','Capers','Cocktail','Dijon mustard','Dill relish','Honey mustard','Horseradish','Jam','Jelly','Ketchup','Lemon juice','Lime juice','Marshmallow fluff','Mayonnaise','Mustard','Pickle juice','Pickle relish','Pimento cheese','Relish','Sweet relish','Tartar','Wasabi','Yellow mustard'],
    'Sauces': ['Alfredo','Barbecue','Buffalo','Cheese dip','Cheese','Chili','Chimichurri','Coconut aminos','Cranberry','Curry paste','Duck','Enchilada','Fish','Gochujang','Harissa','Hoisin','Hot','Liquid smoke','Marinara','Mirin','Oyster','Pasta','Pesto','Queso','Salsa','Salsa verde','Sambal oelek','Soy','Sriracha','Steak','Stir-fry','Sweet and sour','Taco','Tamari','Teriyaki','Tomato','Tzatziki','Worcestershire'],
    'Dressings and vinegar': ['Apple cider','Balsamic vinaigrette','Balsamic','Blue cheese','Caesar','Catalina','French','Greek','Honey mustard','Italian','Malt','Poppy seed','Ranch','Raspberry vinaigrette','Red wine','Rice','Salad','Sesame ginger','Sherry','Syrup','Thousand Island','Vinaigrette','White','White wine']
  },
  'Snacks': {
    'Chips and crackers': ['Animal','Bagel','Cheese','Cheese crisps','Cheese puffs','Corn','Crispbread','Graham','Kettle','Pita','Plantain','Popcorn','Pork rinds','Potato','Pretzels','Rice cakes','Saltine','Seaweed','Tortilla','Veggie','Water','Wheat'],
    'Sweet snacks': ['Brownies (packaged)','Candy','Candy bars','Cereal bars','Chocolate','Cookies','Cookies (packaged)','Cupcakes (packaged)','Fig bars','Fruit leather','Fruit','Granola bars','Gum','Gummies','Hard candy','Jelly beans','Licorice','Marshmallows','Mints','Peanut butter crackers','Pudding cups','Rice crispy treats','Cakes','Wafer cookies'],
    'Nuts and dried fruit': ['Almonds','Banana chips','Brazil','Cashews','Chia seeds','Coconut chips','Dates','Apricots','Blueberries','Cherries','Cranberries','Figs','Mango','Flax seeds','Hazelnuts','Hemp seeds','Macadamia','Mixed','Peanuts','Peanuts (roasted)','Pecans','Pine','Pistachios','Prunes','Pumpkin seeds','Raisins','Sesame seeds','Sunflower seeds','Trail mix','Walnuts'],
    'Jerky and meat snacks': ['Beef','Beef sticks','Cheese and sausage packs','Meat sticks','Pepperoni sticks','Pork','Summer sausage','Turkey'],
    'Popcorn': ['Caramel corn','Cheese','Kettle corn','Microwave','Bagged','Kernels']
  },
  'Beverages': {
    'Coffee and tea': ['Black','Cappuccino mix','Chai','Ground','Beans','Creamer','Pods','Cold brew','Decaf','Green','Herbal','Hot chocolate mix','Iced coffee','Iced tea','Instant','Matcha','Sweet','Bags'],
    'Juice': ['Apple cider','Apple','Coconut water','Fruit punch','Grape','Grapefruit','Kombucha','Lemon (bottled)','Lemonade','Limeade','Orange','Pineapple','Pomegranate','Prune','Smoothies','Tomato','Vegetable'],
    'Soda and water': ['Bottled','Club','Cola','Cream','Diet','Distilled','Flavored','Ginger ale','Lemon-lime','Mineral','Orange','Root beer','Seltzer','Sparkling','Spring','Tonic'],
    'Energy and sports drinks': ['Electrolyte','Meal replacement shakes','Nutrition shakes','Powdered mix','Protein powder','Protein shakes','Vitamin water'],
    'Beer, wine and spirits': ['Bloody Mary mix','Bourbon','Brandy','Champagne','Cooking','Gin','Hard cider','Hard seltzer','Margarita mix','Red','Rum','Sherry','Sparkling','Tequila','Vodka','Whiskey','White','Coolers'],
    'Mixers and drink mixes': ['Bloody Mary','Cocktail','Grenadine','Lemonade','Margarita','Orange bitters','Powdered iced tea','Simple syrup','Sweet and sour','Tonic water']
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
