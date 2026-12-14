const { todayStr, diffDays } = require('./date');

function normalize(s) {
  return (s || '').trim().toLowerCase();
}

function matchStock(recipe, stockItems) {
  const stockNames = stockItems.map((s) => normalize(s.name));
  const missing = [];
  for (const ing of recipe.ingredients || []) {
    const name = normalize(ing.name);
    if (!name) continue;
    const found = stockNames.some((s) => s && (s.includes(name) || name.includes(s)));
    if (!found) missing.push(ing.name);
  }
  return missing;
}

function usesUrgentIngredient(recipe, stockItems) {
  const today = todayStr();
  const urgentNames = stockItems
    .filter((s) => s.suggestedEatDate && diffDays(today, s.suggestedEatDate) <= 1)
    .map((s) => normalize(s.name));
  return (recipe.ingredients || []).some((ing) => {
    const name = normalize(ing.name);
    return name && urgentNames.some((u) => u && (u.includes(name) || name.includes(u)));
  });
}

module.exports = { normalize, matchStock, usesUrgentIngredient };
