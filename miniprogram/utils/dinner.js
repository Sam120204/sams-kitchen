const cookbook = require('./cookbook');
const { db, COLLECTIONS } = require('./db');
const { readCache } = require('./cache');
const { todayStr } = require('./date');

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

// A date is not a unique document ID across private accounts. Generated IDs
// let both diners save their own choices. Legacy date-keyed rows also have date.
async function findMenu(date) {
  const { data } = await db.collection(COLLECTIONS.menu).where({ date }).orderBy('updatedAt', 'desc').limit(1).get();
  return data[0];
}

async function fetchDinner(date) {
  const row = await findMenu(date);
  if (row && row.items && row.items.length) return { date, items: normalize(row.items) };
  return { date, items: recommend(date), suggested: true };
}

async function getMenuItems(date) {
  const local = cachedDinner(date);
  if (local.pending) return local.items;
  return (await fetchDinner(date)).items;
}

async function saveDinner(date, items) {
  const row = await findMenu(date);
  const collection = db.collection(COLLECTIONS.menu);
  const record = { date, items, updatedAt: db.serverDate() };
  if (row) {
    const result = await collection.doc(row._id).update({ data: record });
    if (result && result.stats && result.stats.updated === 0) throw Error('Menu not updated');
  } else {
    await collection.add({ data: record });
  }
}

// Only dish keys or display names travel in a share. Never transfer a private
// document ID, ingredients, notes or links through a mini-program path.
function shareDinner(date, items) {
  const keys = items.map((item) => {
    const recipe = builtins.get(item.recipeId);
    return recipe ? recipe.key : ':' + item.title.slice(0, 32);
  });
  const title = items.map((r) => r.title).join('、') + '，配米饭';
  return {
    title: '今晚一起吃 ' + title,
    path: '/pages/menu/index?day=' + date + '&dishes=' + encodeURIComponent(JSON.stringify(keys))
  };
}

function sharedItems(query) {
  if (!query || query.day !== todayStr() || !query.dishes) return [];
  try {
    const keys = JSON.parse(query.dishes[0] === '[' ? query.dishes : decodeURIComponent(query.dishes));
    if (!Array.isArray(keys) || !keys.length || keys.length > 34) return [];
    const items = [];
    for (const key of new Set(keys)) {
      if (typeof key !== 'string') return [];
      const dish = builtins.get('builtin-' + key);
      if (dish) items.push(asItem(dish));
      else if (/^:[^\x00-\x1f]{1,32}$/.test(key)) {
        items.push({ recipeId: 'shared-' + items.length, title: key.slice(1) });
      } else return [];
    }
    return items;
  } catch (err) { return []; }
}

module.exports = { recommend, asItem, cachedDinner, fetchDinner, getMenuItems, saveDinner, shareDinner, sharedItems };
