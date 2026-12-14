const catalog = require('./foods');

const foods = [];
const categories = Object.keys(catalog);
for (const category of categories) {
  for (const [key, name, ...aliases] of catalog[category]) {
    foods.push({ key, name, category, terms: [name, ...aliases] });
  }
}

// More specific names such as 番茄酱 should win over 番茄.
const matches = [];
for (const food of foods) {
  for (const term of food.terms) matches.push({ term, key: food.key });
}
matches.sort((a, b) => b.term.length - a.term.length);

function sticker(name) {
  const text = String(name || '').trim().toLowerCase();
  const match = matches.find(({ term }) => text.includes(term));
  return match ? match.key : 'jar';
}

function searchFoods(category, query) {
  const text = query.trim().toLowerCase();
  return foods.filter((food) => {
    if (!text) return food.category === category;
    return food.terms.some((term) => term.includes(text));
  }).map(({ key, name }) => ({ key, name }));
}

module.exports = { sticker, categories, searchFoods };
