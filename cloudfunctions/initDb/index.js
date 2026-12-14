const cloud = require('wx-server-sdk');

cloud.init({ env: process.env.TCB_ENV || process.env.SCF_NAMESPACE || cloud.DYNAMIC_CURRENT_ENV });

const COLLECTIONS = [
  'members',
  'recipe_notes',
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
  let ok = true;
  for (const name of COLLECTIONS) {
    try {
      await db.createCollection(name);
      results[name] = 'created';
    } catch (e) {
      // Generic -1 also covers permission and environment errors.
      const message = e && (e.errMsg || e.message) || '';
      if (/already exists?\b|DATABASE_COLLECTION_EXIST\b|集合已存在/i.test(message)) {
        results[name] = 'exists';
      } else {
        ok = false;
        const code = e && (e.errCode || e.code);
        results[name] = 'error: ' + (code || 'CREATE_COLLECTION_FAILED');
      }
    }
  }
  return { ok, results };
};
