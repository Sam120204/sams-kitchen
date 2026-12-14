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

// A date without a menu is valid. Let failed reads reach the page's retry state.
async function getMenuItems(date) {
  const result = await db.collection(COLLECTIONS.menu).where({ _id: date }).get();
  const menu = result.data[0];
  return (menu && menu.items) || [];
}

module.exports = { db, COLLECTIONS, getMenuItems };
