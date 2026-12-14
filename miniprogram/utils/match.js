const { foodKey } = require('./stickers');

function normalize(s) {
  return (s || '').trim().toLowerCase();
}

function stockKey(name) {
  return foodKey(name) || 'custom:' + normalize(name);
}

function matchStock(recipe, stockItems) {
  const stockNames = stockItems.map((s) => stockKey(s.name));
  const missing = [];
  for (const ing of recipe.ingredients || []) {
    const name = normalize(ing.name);
    if (!name) continue;
    const found = stockNames.includes(stockKey(name));
    if (!found) missing.push(ing.name);
  }
  return missing;
}

module.exports = { normalize, stockKey, matchStock };
