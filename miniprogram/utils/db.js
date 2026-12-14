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

// Mini-program collection.get() only returns the first page by default.
async function readAll(createQuery) {
  const result = [];
  const size = 20;
  while (true) {
    const { data } = await createQuery().skip(result.length).limit(size).get();
    result.push(...data);
    if (data.length < size) return result;
  }
}

module.exports = { readAll, db, COLLECTIONS, getMenuItems };
