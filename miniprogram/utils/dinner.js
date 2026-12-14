const cookbook = require('./cookbook');
const db = require('./db');
const { readCache } = require('./cache');

const builtins = new Map(cookbook.map((r) => [r._id, r]));
const quick = ['strips', 'wings', 'pepper', 'prawn', 'garlic', 'cola', 'shrimp', 'curry', 'spicy', 'drum'];
const slow = ['ribs', 'gamjatang', 'roast', 'beef', 'steam', 'shank', 'belly', 'soup', 'hock', 'tendon'];
const sides = ['water', 'napa', 'lettuce', 'baby', 'egg', 'greens', 'cabbage'];

function asItem(recipe) {
  return { recipeId: recipe._id, title: recipe.title };
}

// Index local calendar days, independent of the device clock, DST and stock.
// Rotate the weekday and weekend pools separately so every main gets a turn.
function recommend(date, avoid = []) {
  const day = Date.parse(date + 'T00:00:00Z') / 86400000;
  const mondayIndex = (day + 3) % 7;
  const week = Math.floor((day + 3) / 7);
  const weekend = mondayIndex >= 5;
  const mains = weekend ? slow : quick;
  const start = weekend ? week * 2 + mondayIndex - 5 : week * 5 + mondayIndex;
  const pick = (pool, startAt, exclude = avoid) => {
    const last = pool.findIndex((key) => avoid.some((r) => r.recipeId === 'builtin-' + key));
    const offset = last < 0 ? startAt : last + 1;
    const at = (i) => builtins.get('builtin-' + pool[(offset + i) % pool.length]);
    for (let i = 0; i < pool.length; i++) {
      const meal = at(i);
      if (!exclude.some((r) => r.recipeId === meal._id)) return asItem(meal);
    }
    return asItem(at(0));
  };
  const main = pick(mains, start);
  const skip = [...avoid];
  if (main.recipeId === 'builtin-shrimp') skip.push({ recipeId: 'builtin-egg' });
  if (['builtin-gamjatang', 'builtin-soup'].includes(main.recipeId)) skip.push({ recipeId: 'builtin-napa' });
  const side = pick(sides, day + week, skip);
  return [main, side];
}

function normalize(items) {
  return items.map((item) => builtins.has(item.recipeId) ? asItem(builtins.get(item.recipeId)) : item);
}

function cachedDinner(date) {
  const saved = readCache('dinner');
  if (saved && saved.date === date && Array.isArray(saved.items) && saved.items.length) {
    return { ...saved, items: normalize(saved.items) };
  }
  return { date, items: recommend(date), suggested: true };
}

async function fetchDinner(date) {
  const [row] = await db.list('menu', date);
  if (row && row.items && row.items.length) return { date, items: normalize(row.items) };
  return { date, items: recommend(date), suggested: true };
}

async function getMenuItems(date) {
  const local = cachedDinner(date);
  if (local.pending) return local.items;
  return (await fetchDinner(date)).items;
}

function saveDinner(date, items) {
  return db.saveMenu({ date, items });
}

module.exports = { recommend, asItem, cachedDinner, fetchDinner, getMenuItems, saveDinner };
