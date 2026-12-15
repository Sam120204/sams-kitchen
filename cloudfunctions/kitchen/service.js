const { createHash } = require('node:crypto');

const schema = {
  ingredients: ['name', 'quantity', 'stickerKey', 'purchaseDate', 'location', 'unitPrice', 'automatic', 'suggestedEatDate', 'packageDate'],
  recipes: ['title', 'tags', 'ingredients', 'seasonings', 'steps', 'notes', 'refLink'],
  menu: ['date', 'items'],
  wishlist: ['title', 'note', 'refLink'],
  calorie_logs: ['date', 'meal', 'food', 'amount', 'calories'],
  shopping_list: ['name', 'quantity', 'checked'],
  recipe_notes: ['note']
};
const sorts = {
  ingredients: ['suggestedEatDate', 'asc'], recipes: ['updatedAt', 'desc'],
  menu: ['updatedAt', 'desc'], calorie_logs: ['date', 'asc']
};
const denied = { error: 'FORBIDDEN' };
const invalid = { error: 'INVALID' };
const validId = (value) => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
const validDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 24);

function project(row, fields) {
  const result = {};
  for (const key of fields) {
    if (Object.hasOwn(row, key)) result[key] = row[key];
  }
  return result;
}

function clean(table, data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || JSON.stringify(data).length > 64000) return null;
  const record = project(data, schema[table]);
  if (!Object.keys(record).length) return null;
  for (const [key, value] of Object.entries(record)) {
    if (key === 'items' || key === 'ingredients') {
      const fields = key === 'items' ? ['recipeId', 'title'] : ['name', 'quantity'];
      if (!Array.isArray(value) || value.length > 200 ||
          !value.every((entry) => entry && fields.every((k) => typeof entry[k] === 'string'))) return null;
      record[key] = value.map((entry) => project(entry, fields));
    } else if (key === 'tags') {
      if (!Array.isArray(value) || !value.every((t) => typeof t === 'string')) return null;
    } else if (key === 'checked' || key === 'automatic') {
      if (typeof value !== 'boolean') return null;
    } else if (key === 'calories' || (key === 'unitPrice' && value !== null)) {
      if (!Number.isFinite(value) || value < 0) return null;
    } else if (key === 'date') {
      if (!validDay(value)) return null;
    } else if (value !== null && typeof value !== 'string') return null;
  }
  return record;
}

async function handle(db, context, event) {
  const { APPID, OPENID, FROM_APPID } = context || {};
  if (!validId(APPID) || !validId(OPENID) || (FROM_APPID && FROM_APPID !== APPID)) return denied;
  const { action, table, id, start, end, offset = 0 } = event || {};
  // A fingerprint identifies this app/account pair. Copying one cannot grant access.
  const binding = hash(JSON.stringify(['binding', APPID, OPENID]));
  if (action === 'binding') return { binding };
  const members = db.collection('members');
  const { data: [home] } = await members.where({ _id: 'household' }).limit(1).get();
  const guest = action === 'session' ? { member: false } : denied;
  if (!home || home.active !== true || home.appId !== APPID) return guest;
  const pair = home.openids;
  const enrolling = home.enrolling === true && validId(home.owner) &&
    Array.isArray(pair) && pair.length === 1 && pair[0] === home.owner;
  if (enrolling) {
    const pending = { _id: 'household', active: true, appId: APPID, owner: home.owner, enrolling: true };
    if (action === 'approve' && OPENID === home.owner) {
      if (typeof id !== 'string' || (id && !/^[0-9a-f]{24}$/.test(id)) || id === binding) return invalid;
      const result = await members.where(pending).update({ data: { approved: id } });
      return result.stats.updated === 1 ? { ok: true } : invalid;
    }
    // Only the original account can complete a pending approval. One atomic
    // conditional update closes enrollment, including concurrent retries.
    if (action === 'session' && OPENID !== home.owner && home.approved === binding) {
      const openids = [home.owner, OPENID];
      const result = await members.where({ ...pending, approved: binding }).update({
        data: { openids, enrolling: false, approved: '' }
      });
      if (result.stats.updated !== 1) return guest;
      return { member: true, scope: hash(JSON.stringify([APPID, openids.slice().sort(), OPENID])) };
    }
  } else if (!Array.isArray(pair) || pair.length !== 2 || new Set(pair).size !== 2 ||
      !pair.every(validId) || (home.owner && !pair.includes(home.owner))) return guest;
  if (!pair.includes(OPENID)) return guest;

  if (action === 'session') {
    const session = { member: true, scope: hash(JSON.stringify([APPID, pair.slice().sort(), OPENID])) };
    if (enrolling) session.enrollment = home.approved ? 'waiting' : 'open';
    return session;
  }
  // Keep shared dinner and note keys stable when the second phone joins.
  const scope = hash(JSON.stringify([APPID, home.owner || pair.slice().sort()]));
  if (typeof table !== 'string' || !Object.hasOwn(schema, table)) return invalid;
  const collection = db.collection(table);
  // Include both members' old private records. Never adopt an unowned/third-party row.
  const filter = { _openid: db.command.in(pair) };
  const view = (row) => project(row, ['_id', 'createdAt', 'updatedAt', ...schema[table]]);

  if (table === 'recipe_notes') {
    if (!validId(id) || !id.startsWith('builtin-')) return invalid;
    const noteId = 'n' + hash(scope + id);
    if (action === 'get') {
      const { data } = await collection.where({ ...filter, _id: noteId }).limit(1).get();
      return { data: data.map(view) };
    }
    if (action !== 'saveNote' || typeof event.note !== 'string' || event.note.length > 4096) return invalid;
    if (event.note && !/^https?:\/\/(?:[\w-]+\.)*(?:xhslink\.com|xiaohongshu\.com|rednote\.com)\/[a-zA-Z0-9_/?&=%+#.-]+$/i.test(event.note)) return invalid;
    await collection.doc(noteId).set({ data: { _openid: OPENID, note: event.note, updatedAt: db.serverDate() } });
    return { ok: true };
  }

  if (table === 'menu' && action === 'list') {
    if (!validDay(start) || offset !== 0) return invalid;
    const sharedId = 'd' + hash(scope + start);
    const { data: shared } = await collection.where({ ...filter, date: start, _id: sharedId }).limit(1).get();
    if (shared.length) return { data: shared.map(view), more: false };
    // Keep menus saved before household sharing available until the first shared save.
    const { data: legacy } = await collection.where({ ...filter, date: start }).orderBy('updatedAt', 'desc').limit(1).get();
    return { data: legacy.map(view), more: false };
  }

  if (action === 'list' || action === 'get') {
    if (action === 'get') {
      if (!validId(id)) return invalid;
      filter._id = id;
    } else if (table === 'calorie_logs') {
      if (!validDay(start) || !validDay(end) || end < start) return invalid;
      filter.date = db.command.gte(start).and(db.command.lte(end));
    }
    if (!Number.isSafeInteger(offset) || offset < 0) return invalid;
    const [field, direction] = sorts[table] || ['createdAt', 'desc'];
    const limit = action === 'get' ? 1 : 50;
    const { data } = await collection.where(filter).orderBy(field, direction).orderBy('_id', 'asc')
      .skip(offset).limit(limit).get();
    return { data: data.map(view), more: limit > 1 && data.length === limit };
  }

  if (table === 'menu') {
    const data = clean(table, event.data);
    if (action !== 'saveMenu' || !data || !data.date || !data.items || !data.items.length) return invalid;
    // Both phones target the same document even on the first simultaneous write.
    await collection.doc('d' + hash(scope + data.date)).set({
      data: { ...data, _openid: OPENID, updatedAt: db.serverDate() }
    });
    return { ok: true };
  }
  if (!['add', 'update', 'remove'].includes(action)) return invalid;
  const data = action === 'remove' ? null : clean(table, event.data);
  if (action !== 'remove' && !data) return invalid;
  if (action === 'add') {
    await collection.add({ data: { ...data, _openid: OPENID, createdAt: db.serverDate(), updatedAt: db.serverDate() } });
    return { ok: true };
  }
  if (!validId(id)) return invalid;
  const target = collection.where({ ...filter, _id: id });
  const result = action === 'remove' ? await target.remove()
    : await target.update({ data: { ...data, updatedAt: db.serverDate() } });
  return result.stats && (result.stats.updated || result.stats.removed) ? { ok: true } : { error: 'NOT_FOUND' };
}

module.exports = { handle };
