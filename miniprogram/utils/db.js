const db = wx.cloud.database();

const COLLECTIONS = {
  ingredients: 'ingredients',
  recipes: 'recipes',
  menu: 'menu',
  wishlist: 'wishlist',
  calorieLogs: 'calorie_logs',
  members: 'members'
};

module.exports = { db, COLLECTIONS };
