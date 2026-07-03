/* ===========================================================
   storage.js — localStorage persistence layer
   Keys used:
     sprout_api_key      -> string
     sprout_model         -> string
     sprout_theme         -> 'dark' | 'light'
     sprout_history        -> JSON array of drafts
     sprout_stats          -> JSON { totalWords, totalDocs, seoScores: [] }
   =========================================================== */

const Storage = (() => {
  const KEYS = {
    apiKey: 'sprout_api_key',
    model: 'sprout_model',
    theme: 'sprout_theme',
    history: 'sprout_history',
    stats: 'sprout_stats'
  };

  function getApiKey() { return localStorage.getItem(KEYS.apiKey) || ''; }
  function setApiKey(key) { localStorage.setItem(KEYS.apiKey, key); }
  function removeApiKey() { localStorage.removeItem(KEYS.apiKey); }

  function getModel() { return localStorage.getItem(KEYS.model) || 'llama-3.3-70b-versatile'; }
  function setModel(model) { localStorage.setItem(KEYS.model, model); }

  function getTheme() { return localStorage.getItem(KEYS.theme) || 'dark'; }
  function setTheme(theme) { localStorage.setItem(KEYS.theme, theme); }

  function getHistory() {
    try { return JSON.parse(localStorage.getItem(KEYS.history)) || []; }
    catch { return []; }
  }
  function saveHistoryItem(item) {
    const list = getHistory();
    list.unshift(item);
    localStorage.setItem(KEYS.history, JSON.stringify(list.slice(0, 200)));
    return list;
  }
  function deleteHistoryItem(id) {
    const list = getHistory().filter(h => h.id !== id);
    localStorage.setItem(KEYS.history, JSON.stringify(list));
    return list;
  }
  function toggleFavorite(id) {
    const list = getHistory().map(h => h.id === id ? { ...h, favorite: !h.favorite } : h);
    localStorage.setItem(KEYS.history, JSON.stringify(list));
    return list;
  }

  function getStats() {
    try {
      return JSON.parse(localStorage.getItem(KEYS.stats)) || { totalWords: 0, totalDocs: 0, seoScores: [] };
    } catch { return { totalWords: 0, totalDocs: 0, seoScores: [] }; }
  }
  function updateStats({ words = 0, addDoc = false, seoScore = null }) {
    const s = getStats();
    s.totalWords += words;
    if (addDoc) s.totalDocs += 1;
    if (seoScore !== null) s.seoScores.push(seoScore);
    localStorage.setItem(KEYS.stats, JSON.stringify(s));
    return s;
  }

  return {
    getApiKey, setApiKey, removeApiKey,
    getModel, setModel,
    getTheme, setTheme,
    getHistory, saveHistoryItem, deleteHistoryItem, toggleFavorite,
    getStats, updateStats
  };
})();