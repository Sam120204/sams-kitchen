const cookbook = require('./cookbook');
const { sticker, foodKey } = require('./stickers');

const categories = ['全部', ...new Set(cookbook.map((r) => r.category)), '自写'];

function mealImage(name, fallback) {
  const dish = cookbook.find((r) => r.title === name);
  return dish ? dish.image : '/assets/food/' + sticker(fallback || name) + '.png';
}

function recipeCards(custom) {
  return [...cookbook, ...custom].map((r) => {
    const names = (r.ingredients || []).map((i) => i.name).filter(Boolean);
    const image = r.image || mealImage(r.title, names[0]);
    const summary = r.key ? r.method + ' · ' + (r.cardTime || r.time.split(' · ')[0]) : names.join('、');
    const search = [r.title, r.keyword, names.join(' '), (r.tags || []).join(' ')].join(' ').toLowerCase();
    return {
      _id: r._id, title: r.title, image, summary, search,
      category: r.key ? r.category : '自写',
      tags: r.tags || [], ingredients: r.ingredients || [],
      url: r.key ? '/pages/recipes/detail?id=' + r._id : '/pages/recipes/edit?id=' + r._id
    };
  });
}

const filters = {
  filter() {
    const { query, category } = this.data;
    const keyword = query.trim().toLowerCase();
    const alias = foodKey(keyword);
    const recipes = (this.cards || this.data.recipes).filter((r) => {
      if (category !== '全部' && r.category !== category) return false;
      return r.search.includes(keyword) || (alias && r.ingredients.some((i) => foodKey(i.name) === alias));
    });
    this.setData({ recipes });
  },
  onSearch(e) {
    this.setData({ query: e.detail.value });
    this.filter();
  },
  selectCategory(e) {
    this.setData({ category: e.currentTarget.dataset.category });
    this.filter();
  },
  clearFilter() {
    this.setData({ category: '全部', query: '' });
    this.filter();
  }
};

module.exports = { mealImage, recipeCards, categories, filters };
