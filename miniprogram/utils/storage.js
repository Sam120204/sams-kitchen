const { foodKey } = require('./stickers');
const { localDate } = require('./date');

const locations = ['冷藏', '冷冻', '常温'];
// USDA FSIS FoodKeeper Product sheet (2021), lower ends in days, for fresh
// purchases. Months use 30 days. Related cuts/varieties are estimates.
// https://catalog.data.gov/dataset/fsis-foodkeeper-data
const windows = {};
function group(keys, fridge, freezer, pantry) {
  for (const key of keys.split(' ')) windows[key] = [fridge, freezer, pantry];
}

group('meat pork loin ribs brisket shank belly lamb', 3, 120); // 34–42, 63, 72
group('spine feet hock tendon strips belly-slice mince', 1, 90); // conservative, 43
group('hen', 1, 360); // 113
group('drumstick wings breast thigh cartilage', 1, 270); // 118
group('salmon fish', 1, 60); // 146
group('shrimp prawn', 1, 180); // 151
group('eggs', 21); // 21, in shell
group('yogurt', 7, 30); // 33
group('tofu', 7, 150); // 168
group('hand-pancake', null, 90); // Frozen packaged flatbread, check the package first.
group('bread bagel', null, 90, 14); // 195
group('apple', 28);
group('avocado banana strawberry blueberry peach pear', 3);
group('crystal-pear plum', 3); // 266, ripe
group('green-grape grape lychee passion-fruit', 7); // 261, 252, 265
group('mandarin orange grapefruit pomelo lemon lime', 10); // 256, whole citrus
group('pineapple cantaloupe', 5); // 267, 496
group('dragon-fruit', 14); // 480
group('cherry raspberry', 2); // 483, 482
group('blackberry', 3); // 253
group('pomegranate', 30); // 269
group('greens napa perilla baby-napa water-spinach leek sprouts', 2);
group('broccoli cauliflower spinach lettuce romaine mushroom button-mushroom enoki', 3);
group('cabbage purple-cabbage celery scallion cilantro scapes zucchini', 7);
group('carrot ginger', 14);
group('cucumber eggplant pepper long-pepper chili', 4);
group('onion red-onion', 60);
group('garlic', 3, null, 30);
group('potato red-potato', 7, null, 30);
group('sweet-potato', null, null, 14);
group('tomato cherry-tomato', 5);
group('mung adzuki beans', null, null, 365); // 333, dry only
group('grain pasta', null, null, 730); // 335, 338
group('curd', 14); // 10, cream cheese
group('butter', 30, 180);
group('cheese cream', 7);
group('ham', 3, 30);
group('bacon', 7, 30);
group('sausage', 1, 30);
group('kiwi mango watermelon', 3);
group('corn', 1, 240);
group('noodles', 1); // fresh rice noodles, compare fresh pasta (332)
group('icecream', null, 180);
group('rice purple-rice', 1); // early check for cooked rice, only when promptly chilled
group('cookies', null, 240, 60);
group('chocolate ketchup chili-sauce', null, null, 365);
group('starch oyster tea', null, null, 540); // 220, 434, 410
group('flour coffee', null, null, 90);
group('oil olive-oil jam peanut', null, null, 180);
group('sesame-oil vinegar honey peppercorn', null, null, 730);
group('soy dark', null, null, 1095); // 360, unopened
group('chilis anise cassia bay sichuan', null, null, 730);
group('oats', null, null, 120);

const shelf = new Set('snow rock sugar brown salt wine beer sesame peel preserved marinade pearls water cola'.split(' '));

function defaultLocation(name) {
  const key = foodKey(name);
  if (['ice', 'icecream', 'frozen', 'fries', 'hand-pancake'].includes(key)) return '冷冻';
  return (windows[key] && windows[key][2]) || shelf.has(key) ? '常温' : '冷藏';
}

function estimate(name, location, purchaseDate) {
  const key = foodKey(name);
  const days = (windows[key] || [])[locations.indexOf(location)];
  if (!days || !purchaseDate) return '';
  const [y, m, d] = purchaseDate.split('-').map(Number);
  return localDate(new Date(y, m - 1, d + days));
}

module.exports = { locations, defaultLocation, estimate };
