const { readCache, writeCache } = require('./cache');
const { db, readAll, COLLECTIONS } = require('./db');

function cachedRecipes() {
  const rows = readCache('recipes');
  return Array.isArray(rows) ? rows : [];
}

let latest = 0;
async function refreshRecipes() {
  const request = ++latest;
  const rows = await readAll(() => db.collection(COLLECTIONS.recipes).orderBy('updatedAt', 'desc'));
  const custom = rows.map(({ _id, title, tags, ingredients }) => ({ _id, title, tags, ingredients }));
  if (request === latest) writeCache('recipes', custom);
  return custom;
}

module.exports = { cachedRecipes, refreshRecipes };
