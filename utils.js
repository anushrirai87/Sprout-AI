/* ===========================================================
   utils.js — small shared helpers used across the app
   =========================================================== */

const Utils = (() => {

  /** Show a toast notification. type: 'success' | 'error' | 'info' */
  function toast(message, type = 'info', duration = 3200) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 200);
    }, duration);
  }

  /** Word count of a string */
  function wordCount(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  /** Character count */
  function charCount(text) {
    return (text || '').length;
  }

  /** Estimated reading time in minutes (200 wpm) */
  function readingTime(text) {
    const words = wordCount(text);
    const mins = Math.max(1, Math.round(words / 200));
    return `${mins} min`;
  }

  /** Very rough Flesch-Kincaid-style reading level estimate */
  function readingLevel(text) {
    const words = wordCount(text);
    if (!words) return '–';
    const sentences = Math.max(1, (text.match(/[.!?]+/g) || []).length);
    const syllables = (text.match(/[aeiouyAEIOUY]+/g) || []).length;
    const score = 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / Math.max(1, words));
    if (score >= 90) return 'Very easy';
    if (score >= 70) return 'Easy';
    if (score >= 50) return 'Medium';
    if (score >= 30) return 'Hard';
    return 'Advanced';
  }

  /** Rough estimated SEO score out of 100 based on keyword presence, length, headings */
  function estimateSeoScore(text, keywords) {
    if (!text) return 0;
    let score = 40;
    const words = wordCount(text);
    if (words >= 300) score += 15;
    if (words >= 600) score += 10;
    const hasHeadings = /\n#{1,3}\s|\n[A-Z][^\n]{0,60}:\n/.test(text);
    if (hasHeadings) score += 10;
    const kwList = (keywords || '').split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
    if (kwList.length) {
      const lower = text.toLowerCase();
      const found = kwList.filter(k => lower.includes(k));
      score += Math.round((found.length / kwList.length) * 20);
    } else {
      score += 10;
    }
    if (/\n[-*]\s/.test(text)) score += 5;
    return Math.max(0, Math.min(100, score));
  }

  /** Keyword density map */
  function keywordDensity(text, keywords) {
    const kwList = (keywords || '').split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
    const totalWords = Math.max(1, wordCount(text));
    const lower = (text || '').toLowerCase();
    return kwList.map(k => {
      const occurrences = (lower.match(new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g')) || []).length;
      return { keyword: k, density: ((occurrences / totalWords) * 100).toFixed(1) };
    });
  }

  /** Rough grammar score placeholder — checks for double spaces, repeated words, etc. */
  function estimateGrammarScore(text) {
    if (!text) return '–';
    let issues = 0;
    issues += (text.match(/\s{2,}/g) || []).length;
    issues += (text.match(/\b(\w+)\s+\1\b/gi) || []).length;
    issues += (text.match(/[a-z]\.[A-Z]/g) || []).length;
    const score = Math.max(60, 100 - issues * 4);
    return `${score}/100`;
  }

  function debounce(fn, wait = 300) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function uid() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function formatDate(ts) {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  return {
    toast, wordCount, charCount, readingTime, readingLevel,
    estimateSeoScore, keywordDensity, estimateGrammarScore,
    debounce, uid, escapeHtml, formatDate
  };
})();