// WeChat isolates local storage by account and app. Keep each collection in
// its own bounded slot, and never make a cloud operation depend on disk space.
const { cloudbaseEnv } = require('../config');
const access = require('./access');
const prefix = () => 'kitchen.v2.' + cloudbaseEnv + '.' + access.scope() + '.';

function readCache(key) {
  if (!access.scope()) return null;
  try { return wx.getStorageSync(prefix() + key) || null; }
  catch (err) { return null; }
}

function writeCache(key, value) {
  if (!access.scope()) return false;
  try {
    wx.setStorageSync(prefix() + key, value);
    return true;
  } catch (err) {
    try { wx.removeStorageSync(prefix() + key); } catch (ignored) {}
    return false;
  }
}

// Render the last successful read immediately, then refresh in place. A slow
// request for a previous tab visit or log date must never paint over a new one.
async function loadCachedRows(page, key, fetchRows, present, error, { date = '', quiet = false } = {}) {
  const caller = access.scope();
  const request = page.cacheRequest = (page.cacheRequest || 0) + 1;
  const saved = quiet ? page.lastRows : readCache(key);
  const available = saved && saved.date === date && Array.isArray(saved.rows);
  if (!quiet) {
    if (available) {
      page.setData({ ...present(saved.rows), loading: false, error: '', stale: false });
    } else {
      page.setData({ loading: true, error: '', stale: false });
    }
  }
  try {
    const rows = await fetchRows();
    if (caller !== access.scope() || request !== page.cacheRequest) return;
    const unchanged = available && JSON.stringify(rows) === JSON.stringify(saved.rows);
    page.lastRows = { date, rows };
    if (!unchanged) writeCache(key, page.lastRows);
    if (quiet && unchanged && !page.data.stale && !page.data.error) return;
    page.setData({ ...present(rows), loading: false, error: '', stale: false });
  } catch (err) {
    if (caller !== access.scope() || request !== page.cacheRequest || quiet) return;
    page.setData({ loading: false, stale: !!available, error: available ? '' : error });
  }
}

module.exports = { readCache, writeCache, loadCachedRows };
