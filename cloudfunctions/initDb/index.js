const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

const COLLECTIONS = [
  'members',
  'ingredients',
  'recipes',
  'menu',
  'wishlist',
  'calorie_logs',
  'shopping_list'
];

exports.main = async () => {
  const db = cloud.database();
  const results = {};
  for (const name of COLLECTIONS) {
    try {
      await db.createCollection(name);
      results[name] = 'created';
    } catch (e) {
      if (e && e.errCode === -1 || (e && /exist/i.test(e.errMsg || ''))) {
        results[name] = 'exists';
      } else {
        results[name] = `error: ${(e && e.errMsg) || e}`;
      }
    }
  }
  return { ok: true, results };
};
