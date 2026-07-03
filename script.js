/* ===========================================================
   script.js — main app logic: options, prompt building,
   generation flow, quick actions, settings, history, theme
   =========================================================== */

(() => {
  'use strict';

  /* ---------- Option data ---------- */
  const CONTENT_TYPES = [
    'Blog Post', 'Article', 'Instagram Caption', 'LinkedIn Post', 'Twitter/X Post',
    'Facebook Post', 'Product Description', 'Email', 'Story', 'Essay', 'Ad Copy',
    'Landing Page Copy', 'YouTube Script', 'Video Description', 'Podcast Script',
    'Press Release', 'Resume Summary', 'Cover Letter', 'Business Proposal',
    'Marketing Copy', 'Newsletter', 'Case Study', 'FAQ', 'Website Content',
    'Job Description', 'Custom'
  ];
  const TONES = ['Professional', 'Friendly', 'Casual', 'Formal', 'Persuasive', 'Funny', 'Inspirational', 'Luxury', 'Technical', 'Academic', 'Conversational'];
  const LANGUAGES = ['English', 'Hindi', 'French', 'German', 'Spanish', 'Japanese', 'Chinese', 'Arabic'];
  const LENGTHS = [
    { key: 'short', label: 'Short', words: '~150' },
    { key: 'medium', label: 'Medium', words: '~400' },
    { key: 'long', label: 'Long', words: '~800' },
    { key: 'verylong', label: 'Very long', words: '~1500' }
  ];
  const AUDIENCES = ['General', 'Students', 'Professionals', 'Businesses', 'Developers', 'Beginners', 'Experts', 'Parents', 'Teachers', 'Customers'];

  /* ---------- DOM refs ---------- */
  const $ = id => document.getElementById(id);
  const contentTypeEl = $('contentType');
  const topicEl = $('topic');
  const keywordsEl = $('keywords');
  const toneEl = $('tone');
  const languageEl = $('language');
  const lengthPillsEl = $('lengthPills');
  const creativityEl = $('creativity');
  const creativityLabelEl = $('creativityLabel');
  const audienceEl = $('audience');
  const toggleSeo = $('toggleSeo');
  const toggleEmoji = $('toggleEmoji');
  const toggleCta = $('toggleCta');
  const instructionsEl = $('instructions');
  const generateBtn = $('generateBtn');
  const clearBtn = $('clearBtn');
  const modelSelect = $('modelSelect');

  const outputText = $('outputText');
  const emptyState = $('emptyState');
  const skeleton = $('skeleton');
  const errorState = $('errorState');
  const errorMessage = $('errorMessage');
  const retryBtn = $('retryBtn');

  let currentLength = 'medium';
  let lastAction = null; // for retry
  let undoStack = [];
  let redoStack = [];

  /* ---------- Populate selects ---------- */
  function fillSelect(el, items, selected) {
    el.innerHTML = items.map(i => `<option value="${Utils.escapeHtml(i)}">${Utils.escapeHtml(i)}</option>`).join('');
    if (selected) el.value = selected;
  }
  fillSelect(contentTypeEl, CONTENT_TYPES, 'Blog Post');
  fillSelect(toneEl, TONES, 'Professional');
  fillSelect(languageEl, LANGUAGES, 'English');
  fillSelect(audienceEl, AUDIENCES, 'General');

  lengthPillsEl.innerHTML = LENGTHS.map((l, i) => `
    <input type="radio" name="length" id="len-${l.key}" value="${l.key}" ${l.key === 'medium' ? 'checked' : ''}>
    <label for="len-${l.key}">${l.label} <span class="hint">${l.words}</span></label>
  `).join('');
  lengthPillsEl.addEventListener('change', e => { currentLength = e.target.value; });

  creativityEl.addEventListener('input', () => {
    const v = Number(creativityEl.value);
    creativityLabelEl.textContent = v < 33 ? 'Low' : v < 67 ? 'Medium' : 'High';
  });

  modelSelect.value = Storage.getModel();
  modelSelect.addEventListener('change', () => Storage.setModel(modelSelect.value));

  /* ---------- Theme ---------- */
  function applyTheme(theme) {
    document.body.dataset.theme = theme;
    $('themeIconSun').style.display = theme === 'dark' ? 'block' : 'none';
    $('themeIconMoon').style.display = theme === 'dark' ? 'none' : 'block';
    Storage.setTheme(theme);
  }
  applyTheme(Storage.getTheme());
  $('themeToggle').addEventListener('click', () => {
    applyTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark');
  });

  /* ---------- API status pill ---------- */
  function refreshApiStatus() {
    const hasKey = !!Storage.getApiKey();
    const pill = $('apiStatusPill');
    pill.classList.toggle('active', hasKey);
    $('apiStatusText').textContent = hasKey ? 'Key set' : 'No key';
    $('statApi').textContent = hasKey ? 'Connected' : 'Not set';
  }
  refreshApiStatus();

  /* ---------- Settings modal ---------- */
  const settingsOverlay = $('settingsOverlay');
  $('settingsBtn').addEventListener('click', () => {
    $('apiKeyInput').value = Storage.getApiKey();
    $('keyValidationStatus').textContent = '';
    $('keyValidationStatus').className = 'key-status';
    settingsOverlay.classList.add('open');
  });
  $('closeSettings').addEventListener('click', () => settingsOverlay.classList.remove('open'));
  settingsOverlay.addEventListener('click', e => { if (e.target === settingsOverlay) settingsOverlay.classList.remove('open'); });

  $('toggleKeyVisibility').addEventListener('click', () => {
    const input = $('apiKeyInput');
    const isPw = input.type === 'password';
    input.type = isPw ? 'text' : 'password';
    $('toggleKeyVisibility').textContent = isPw ? 'Hide' : 'Show';
  });

  $('saveKeyBtn').addEventListener('click', () => {
    const key = $('apiKeyInput').value.trim();
    if (!key) { Utils.toast('Enter an API key first.', 'error'); return; }
    Storage.setApiKey(key);
    refreshApiStatus();
    Utils.toast('API key saved locally.', 'success');
  });

  $('removeKeyBtn').addEventListener('click', () => {
    Storage.removeApiKey();
    $('apiKeyInput').value = '';
    refreshApiStatus();
    Utils.toast('API key removed.', 'info');
  });

  $('validateKeyBtn').addEventListener('click', async () => {
    const key = $('apiKeyInput').value.trim();
    if (!key) { Utils.toast('Enter an API key first.', 'error'); return; }
    const statusEl = $('keyValidationStatus');
    statusEl.textContent = 'Validating…';
    statusEl.className = 'key-status';
    const result = await Groq.validateKey(key);
    statusEl.textContent = result.message;
    statusEl.className = `key-status ${result.valid ? 'ok' : 'err'}`;
  });

  /* ---------- Prompt building ---------- */
  function buildPrompt() {
    const type = contentTypeEl.value;
    const topic = topicEl.value.trim();
    const keywords = keywordsEl.value.trim();
    const tone = toneEl.value;
    const language = languageEl.value;
    const lengthInfo = LENGTHS.find(l => l.key === currentLength);
    const creativity = Number(creativityEl.value);
    const audience = audienceEl.value;
    const seo = toggleSeo.checked;
    const emoji = toggleEmoji.checked;
    const cta = toggleCta.checked;
    const extra = instructionsEl.value.trim();

    if (!topic) {
      Utils.toast('Add a topic before generating.', 'error');
      return null;
    }

    let prompt = `Write a ${tone.toLowerCase()} ${type.toLowerCase()} in ${language} about: "${topic}".`;
    prompt += ` Target length: ${lengthInfo.label.toLowerCase()} (approximately ${lengthInfo.words} words).`;
    prompt += ` Target audience: ${audience.toLowerCase()}.`;
    if (keywords) prompt += ` Naturally include these keywords where relevant: ${keywords}.`;
    if (seo) prompt += ` Optimize for SEO: use a clear structure with headings, bullet points where useful, and natural keyword placement.`;
    if (emoji) prompt += ` Include relevant emojis where appropriate.`;
    else prompt += ` Do not use emojis.`;
    if (cta) prompt += ` End with a strong, relevant call to action.`;
    prompt += ` Creativity level: ${creativity}/100 (${creativity < 33 ? 'stick close to conventional, safe phrasing' : creativity < 67 ? 'balanced originality' : 'be bold, vivid, and original in phrasing'}).`;
    if (extra) prompt += ` Additional instructions: ${extra}.`;
    prompt += ` Output only the finished content — no titles like "Here is your content", no explanations.`;

    return prompt;
  }

  /* ---------- Output state helpers ---------- */
  function showEmpty() {
    emptyState.style.display = 'flex';
    outputText.style.display = 'none';
    skeleton.style.display = 'none';
    errorState.style.display = 'none';
  }
  function showSkeleton() {
    emptyState.style.display = 'none';
    outputText.style.display = 'none';
    skeleton.style.display = 'flex';
    errorState.style.display = 'none';
  }
  function showError(msg) {
    emptyState.style.display = 'none';
    outputText.style.display = 'none';
    skeleton.style.display = 'none';
    errorState.style.display = 'flex';
    errorMessage.textContent = msg;
  }
  function showText(text, { animate = true } = {}) {
    emptyState.style.display = 'none';
    skeleton.style.display = 'none';
    errorState.style.display = 'none';
    outputText.style.display = 'block';

    if (!animate) {
      outputText.textContent = text;
      updateMetrics();
      return;
    }
    outputText.textContent = '';
    outputText.classList.add('typing');
    let i = 0;
    const chunk = Math.max(1, Math.round(text.length / 200));
    const interval = setInterval(() => {
      i += chunk;
      outputText.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(interval);
        outputText.textContent = text;
        outputText.classList.remove('typing');
      }
      updateMetrics();
      outputText.scrollTop = outputText.scrollHeight;
    }, 12);
  }

  function getOutput() { return outputText.textContent || ''; }

  function pushUndo() {
    undoStack.push(getOutput());
    if (undoStack.length > 30) undoStack.shift();
    redoStack = [];
  }

  function updateMetrics() {
    const text = getOutput();
    $('mWords').textContent = Utils.wordCount(text);
    $('mChars').textContent = Utils.charCount(text);
    $('mReadTime').textContent = Utils.readingTime(text);
    $('mLevel').textContent = Utils.readingLevel(text);
    $('mSeo').textContent = text ? `${Utils.estimateSeoScore(text, keywordsEl.value)}` : '–';
    $('mGrammar').textContent = Utils.estimateGrammarScore(text);
  }
  outputText.addEventListener('input', Utils.debounce(updateMetrics, 250));

  /* ---------- Generation flow ---------- */
  async function runGeneration(promptFn, { append = false } = {}) {
    if (!Storage.getApiKey()) {
      Utils.toast('Add your Groq API key in Settings first.', 'error');
      settingsOverlay.classList.add('open');
      return;
    }
    const prompt = promptFn();
    if (!prompt) return;

    lastAction = () => runGeneration(promptFn, { append });
    generateBtn.classList.add('loading');
    document.querySelectorAll('.qa-btn').forEach(b => b.disabled = true);
    showSkeleton();

    try {
      const creativity = Number(creativityEl.value) / 100;
      const result = await Groq.complete(prompt, { temperature: Math.min(1, 0.3 + creativity * 0.9) });
      pushUndo();
      const finalText = append ? `${getOutput()}\n\n${result}` : result;
      showText(finalText);
      Storage.updateStats({ words: Utils.wordCount(result), addDoc: !append, seoScore: Utils.estimateSeoScore(finalText, keywordsEl.value) });
      refreshDashboard();
      Utils.toast('Content generated.', 'success');
    } catch (err) {
      showError(err.message || 'Generation failed.');
      Utils.toast(err.message || 'Generation failed.', 'error');
    } finally {
      generateBtn.classList.remove('loading');
      document.querySelectorAll('.qa-btn').forEach(b => b.disabled = false);
    }
  }

  generateBtn.addEventListener('click', () => runGeneration(buildPrompt));
  retryBtn.addEventListener('click', () => { if (lastAction) lastAction(); });

  clearBtn.addEventListener('click', () => {
    topicEl.value = ''; keywordsEl.value = ''; instructionsEl.value = '';
    showEmpty();
    Utils.toast('Cleared draft settings.', 'info');
  });

  /* ---------- Quick actions ---------- */
  const QA_PROMPTS = {
    improve: text => `Improve the clarity, flow, and impact of this content while preserving its meaning and length. Return only the improved version:\n\n${text}`,
    expand: text => `Expand this content with more detail, examples, and depth, roughly doubling its length. Return only the expanded version:\n\n${text}`,
    shorten: text => `Shorten this content to about half its length while keeping the key points. Return only the shortened version:\n\n${text}`,
    rewrite: text => `Rewrite this content completely with fresh phrasing, keeping the same meaning and length. Return only the rewritten version:\n\n${text}`,
    seo: text => `Rewrite this content to be more SEO friendly: add clear headings, natural keyword usage, and scannable structure. Return only the rewritten version:\n\n${text}`,
    humanize: text => `Rewrite this content so it reads naturally and conversationally, as if written by a human, removing robotic or repetitive AI phrasing. Return only the rewritten version:\n\n${text}`,
    grammar: text => `Fix all grammar, spelling, and punctuation errors in this content without changing its meaning or style. Return only the corrected version:\n\n${text}`,
    continue: text => `Continue this content naturally from where it leaves off, matching its tone and style, adding a substantial next section. Return only the new continuation text, do not repeat the original:\n\n${text}`
  };

  document.querySelectorAll('.qa-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      const current = getOutput().trim();
      if (!current) { Utils.toast('Generate some content first.', 'error'); return; }
      const append = action === 'continue';
      runGeneration(() => QA_PROMPTS[action](current), { append });
    });
  });

  /* ---------- Output toolbar ---------- */
  $('copyBtn').addEventListener('click', async () => {
    const text = getOutput();
    if (!text) return Utils.toast('Nothing to copy yet.', 'error');
    const ok = await Exporter.copyToClipboard(text);
    Utils.toast(ok ? 'Copied to clipboard.' : 'Copy failed.', ok ? 'success' : 'error');
  });
  $('downloadTxtBtn').addEventListener('click', () => {
    const text = getOutput();
    if (!text) return Utils.toast('Nothing to download yet.', 'error');
    Exporter.downloadTxt(text);
    Utils.toast('Downloaded .txt', 'success');
  });
  $('downloadDocBtn').addEventListener('click', () => {
    const text = getOutput();
    if (!text) return Utils.toast('Nothing to download yet.', 'error');
    Exporter.downloadDoc(text);
    Utils.toast('Downloaded .doc', 'success');
  });
  $('downloadPdfBtn').addEventListener('click', () => {
    const text = getOutput();
    if (!text) return Utils.toast('Nothing to download yet.', 'error');
    Exporter.downloadPdf(text);
    Utils.toast('Downloaded .pdf', 'success');
  });
  $('printBtn').addEventListener('click', () => {
    const text = getOutput();
    if (!text) return Utils.toast('Nothing to print yet.', 'error');
    Exporter.printText(text, topicEl.value || 'Sprout Content');
  });
  $('saveBtn').addEventListener('click', () => {
    const text = getOutput();
    if (!text) return Utils.toast('Nothing to save yet.', 'error');
    const item = {
      id: Utils.uid(),
      title: topicEl.value.trim() || contentTypeEl.value,
      type: contentTypeEl.value,
      text,
      favorite: false,
      createdAt: Date.now()
    };
    Storage.saveHistoryItem(item);
    renderHistory();
    Utils.toast('Saved to history.', 'success');
  });

  /* ---------- Speech ---------- */
  const speechControls = $('speechControls');
  const voiceSelect = $('voiceSelect');
  function populateVoices() {
    const voices = Speech.loadVoices();
    voiceSelect.innerHTML = voices.map(v => `<option value="${v.name}">${v.name} (${v.lang})</option>`).join('');
  }
  populateVoices();
  window.speechSynthesis && (window.speechSynthesis.onvoiceschanged = populateVoices);

  $('speakBtn').addEventListener('click', () => {
    const text = getOutput();
    if (!text) return Utils.toast('Nothing to read yet.', 'error');
    speechControls.style.display = 'flex';
    Speech.speak(text, {
      voiceName: voiceSelect.value,
      rate: Number($('rateRange').value),
      pitch: Number($('pitchRange').value),
      volume: Number($('volumeRange').value),
      onEnd: () => { $('stopSpeakBtn').disabled = true; }
    });
    $('stopSpeakBtn').disabled = false;
  });
  $('stopSpeakBtn').addEventListener('click', () => {
    Speech.stop();
    $('stopSpeakBtn').disabled = true;
  });

  /* ---------- Dashboard ---------- */
  function refreshDashboard() {
    const stats = Storage.getStats();
    const history = Storage.getHistory();
    $('statWords').textContent = stats.totalWords.toLocaleString();
    $('statDocs').textContent = stats.totalDocs.toLocaleString();
    $('statSeo').textContent = stats.seoScores.length
      ? Math.round(stats.seoScores.reduce((a, b) => a + b, 0) / stats.seoScores.length)
      : '–';
    $('statFavs').textContent = history.filter(h => h.favorite).length;
  }

  /* ---------- History ---------- */
  const historyListEl = $('historyList');
  const historyEmptyEl = $('historyEmpty');

  function renderHistory(filter = '') {
    const items = Storage.getHistory().filter(h =>
      !filter || h.title.toLowerCase().includes(filter.toLowerCase()) || h.text.toLowerCase().includes(filter.toLowerCase())
    );
    historyListEl.innerHTML = '';
    if (!items.length) {
      historyEmptyEl.style.display = 'block';
      return;
    }
    historyEmptyEl.style.display = 'none';
    items.forEach(item => {
      const el = document.createElement('div');
      el.className = 'history-item';
      el.innerHTML = `
        <button class="h-fav ${item.favorite ? 'active' : ''}" title="Favorite">★</button>
        <div class="h-main">
          <div class="h-title">${Utils.escapeHtml(item.title)}</div>
          <div class="h-meta">${Utils.escapeHtml(item.type)} · ${Utils.formatDate(item.createdAt)} · ${Utils.wordCount(item.text)} words</div>
        </div>
        <button class="h-del" title="Delete">Delete</button>
      `;
      el.querySelector('.h-main').addEventListener('click', () => {
        showText(item.text, { animate: false });
        window.scrollTo({ top: $('writer').offsetTop - 80, behavior: 'smooth' });
        Utils.toast('Loaded from history.', 'info');
      });
      el.querySelector('.h-fav').addEventListener('click', e => {
        e.stopPropagation();
        Storage.toggleFavorite(item.id);
        renderHistory(historySearch.value);
        refreshDashboard();
      });
      el.querySelector('.h-del').addEventListener('click', e => {
        e.stopPropagation();
        Storage.deleteHistoryItem(item.id);
        renderHistory(historySearch.value);
        refreshDashboard();
        Utils.toast('Removed from history.', 'info');
      });
      historyListEl.appendChild(el);
    });
  }

  const historySearch = $('historySearch');
  historySearch.addEventListener('input', Utils.debounce(() => renderHistory(historySearch.value), 200));

  /* ---------- Footer info modals (About/Privacy/Terms/Contact) ---------- */
  const FOOTER_COPY = {
    about: 'Sprout is a lightweight, frontend-only AI content writer built on the Groq API. Everything — your API key, history, and drafts — stays in your browser.',
    privacy: 'Sprout does not run a backend and does not collect your data. Your API key and generated drafts are stored only in your browser\'s localStorage.',
    terms: 'Sprout is provided as-is. You are responsible for your own Groq API usage and any costs associated with it.',
    contact: 'Questions or feedback? Reach out via the GitHub repository linked in the footer.'
  };
  document.querySelectorAll('[data-modal]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      Utils.toast(FOOTER_COPY[link.dataset.modal] || '', 'info', 5000);
    });
  });

  /* ---------- Keyboard shortcuts ---------- */
  document.addEventListener('keydown', e => {
    const meta = e.ctrlKey || e.metaKey;
    if (meta && e.key === 'Enter') { e.preventDefault(); generateBtn.click(); }
    if (meta && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      if (undoStack.length) {
        redoStack.push(getOutput());
        showText(undoStack.pop(), { animate: false });
      }
    }
    if (meta && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
      e.preventDefault();
      if (redoStack.length) {
        undoStack.push(getOutput());
        showText(redoStack.pop(), { animate: false });
      }
    }
    if (e.key === 'Escape') settingsOverlay.classList.remove('open');
  });

  /* ---------- Auto-save draft settings ---------- */
  const DRAFT_KEY = 'sprout_draft_settings';
  function autoSaveDraft() {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({
      contentType: contentTypeEl.value, topic: topicEl.value, keywords: keywordsEl.value,
      tone: toneEl.value, language: languageEl.value, length: currentLength,
      creativity: creativityEl.value, audience: audienceEl.value,
      seo: toggleSeo.checked, emoji: toggleEmoji.checked, cta: toggleCta.checked,
      instructions: instructionsEl.value
    }));
  }
  function restoreDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (!d) return;
      contentTypeEl.value = d.contentType || contentTypeEl.value;
      topicEl.value = d.topic || '';
      keywordsEl.value = d.keywords || '';
      toneEl.value = d.tone || toneEl.value;
      languageEl.value = d.language || languageEl.value;
      currentLength = d.length || 'medium';
      const radio = document.getElementById(`len-${currentLength}`);
      if (radio) radio.checked = true;
      creativityEl.value = d.creativity ?? 55;
      creativityEl.dispatchEvent(new Event('input'));
      audienceEl.value = d.audience || audienceEl.value;
      toggleSeo.checked = d.seo ?? true;
      toggleEmoji.checked = d.emoji ?? false;
      toggleCta.checked = d.cta ?? true;
      instructionsEl.value = d.instructions || '';
    } catch { /* ignore */ }
  }
  restoreDraft();
  ['input', 'change'].forEach(evt => {
    document.querySelector('.controls-panel').addEventListener(evt, Utils.debounce(autoSaveDraft, 400));
  });

  /* ---------- Init ---------- */
  showEmpty();
  refreshDashboard();
  renderHistory();
})();