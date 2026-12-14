const { foodKey } = require('./stickers');
const { todayStr, diffDays } = require('./date');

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

function usesUrgentIngredient(recipe, stockItems) {
  const today = todayStr();
  const urgentNames = stockItems
    .filter((s) => s.suggestedEatDate && diffDays(today, s.suggestedEatDate) <= 1)
    .map((s) => stockKey(s.name));
  return (recipe.ingredients || []).some((ing) => {
    const name = normalize(ing.name);
    return name && urgentNames.includes(stockKey(name));
  });
}

module.exports = { normalize, stockKey, matchStock, usesUrgentIngredient };
