const db = wx.cloud.database();

const COLLECTIONS = {
  ingredients: 'ingredients',
  recipes: 'recipes',
  menu: 'menu',
  wishlist: 'wishlist',
  calorieLogs: 'calorie_logs',
  shoppingList: 'shopping_list',
  members: 'members'
};

module.exports = { db, COLLECTIONS };
