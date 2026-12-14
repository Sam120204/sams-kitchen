const access = require('./access');
const { examples } = require('./demo');

async function list(table, start, end) {
  await access.ready();
  if (!access.scope()) return examples(table, start, end);
  const result = [];
  const dates = {};
  if (start) dates.start = start;
  if (end) dates.end = end;
  while (true) {
    const response = await access.request({ action: 'list', table, ...dates, offset: result.length });
    result.push(...response.data);
    if (!response.more || !response.data.length) return result;
  }
}

async function get(table, id) {
  const response = await access.request({ action: 'get', table, id });
  return response.data[0];
}

const add = (table, data) => access.request({ action: 'add', table, data });
const update = (table, id, data) => access.request({ action: 'update', table, id, data });
const remove = (table, id) => access.request({ action: 'remove', table, id });
const saveMenu = (data) => access.request({ action: 'saveMenu', table: 'menu', data });
const saveNote = (id, note) => access.request({ action: 'saveNote', table: 'recipe_notes', id, note });

module.exports = { list, get, add, update, remove, saveMenu, saveNote };
