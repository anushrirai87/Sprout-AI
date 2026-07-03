/* ===========================================================
   groq.js — thin wrapper around the Groq chat completions API
   Uses fetch() only, no SDK. API key never hardcoded — pulled
   from Storage (localStorage) at call time.
   =========================================================== */

const Groq = (() => {
  const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

  /**
   * Send a chat completion request.
   * @param {string} prompt - user prompt
   * @param {object} opts - { model, temperature, systemPrompt }
   * @returns {Promise<string>} generated text
   */
  async function complete(prompt, opts = {}) {
    const apiKey = Storage.getApiKey();
    if (!apiKey) {
      throw new Error('No API key set. Open Settings and add your Groq API key.');
    }

    const {
      model = Storage.getModel(),
      temperature = 0.7,
      systemPrompt = 'You are an expert professional content writer. Write polished, well-structured content exactly matching the user\'s instructions. Do not add meta-commentary, disclaimers, or explanations — output only the requested content.'
    } = opts;

    let response;
    try {
      response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: 4096,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ]
        })
      });
    } catch (networkErr) {
      throw new Error('Network error reaching Groq. Check your connection and try again.');
    }

    if (!response.ok) {
      let detail = '';
      try {
        const errJson = await response.json();
        detail = errJson?.error?.message || '';
      } catch { /* ignore parse failure */ }

      if (response.status === 401) throw new Error('Invalid API key. Please check it in Settings.');
      if (response.status === 429) throw new Error('Rate limit reached. Wait a moment and try again.');
      throw new Error(detail || `Groq request failed (${response.status}).`);
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error('Groq returned an empty response.');
    return text.trim();
  }

  /** Validate an API key by making a minimal, cheap request */
  async function validateKey(apiKey) {
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          max_tokens: 5,
          messages: [{ role: 'user', content: 'Reply with OK.' }]
        })
      });
      if (response.status === 401) return { valid: false, message: 'Invalid API key.' };
      if (!response.ok) {
        // Any other response (including rate limit) still implies the key format was accepted.
        if (response.status === 429) return { valid: true, message: 'Key looks valid (rate-limited right now).' };
        return { valid: false, message: `Unexpected response (${response.status}).` };
      }
      return { valid: true, message: 'Key is valid and working.' };
    } catch {
      return { valid: false, message: 'Could not reach Groq to validate the key.' };
    }
  }

  return { complete, validateKey };
})();