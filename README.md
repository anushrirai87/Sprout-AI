# 🌱 Sprout — AI Content Writer

A premium, fully responsive AI content writer built with **vanilla HTML, CSS, and JavaScript** — no frameworks, no build tools, no backend. Powered by the **Groq API** (`llama-3.3-70b-versatile` and other models), running entirely in the browser.

![Made with](https://img.shields.io/badge/stack-HTML%20%7C%20CSS%20%7C%20JS-10B981?style=flat-square)
![Backend](https://img.shields.io/badge/backend-none-0F9D58?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-34D399?style=flat-square)

## ✨ Features

- **25+ content types** — blog posts, social captions, emails, scripts, proposals, resumes, and more
- **Full prompt control** — topic, keywords, tone, language (8 supported), length, creativity slider, target audience, custom instructions
- **SEO / emoji / CTA toggles** for fine-grained output control
- **One-click AI actions** — Improve, Expand, Shorten, Rewrite, SEO-friendly, Humanize, Fix grammar, Continue writing
- **Live output metrics** — word count, character count, reading time, reading level, estimated SEO score, grammar score
- **Read aloud** — Web Speech API with voice, speed, pitch, and volume controls
- **Export anywhere** — copy, download as `.txt` / `.doc` / `.pdf`, print, or share
- **History** — save, search, favorite, and reopen past drafts (stored locally)
- **Dashboard** — words generated, documents created, average SEO score, favorites, API status
- **Dark / light mode**, glassmorphism UI, fully responsive, keyboard shortcuts (`⌘/Ctrl + Enter` to generate, `⌘/Ctrl + Z` to undo)
- **Bring your own key** — your Groq API key is stored only in your browser's `localStorage` and never leaves your device except to call Groq directly

## 🚀 Getting Started

1. **Download or clone** this folder.
2. Open **`index.html`** directly in any modern browser — that's it, no install or server required.
3. Click **Settings** in the top navbar and paste your Groq API key.
   - Get a free key at [console.groq.com](https://console.groq.com/keys)
   - Click **Validate** to confirm it works, then **Save**
4. Fill in a topic under **Writer**, adjust any settings you like, and click **Generate content**.

## 📁 Project Structure

```
sprout-ai-writer/
├── index.html      # Page structure and layout
├── style.css        # Design system, theme, responsive styles
├── script.js        # App logic — UI wiring, prompt building, state
├── groq.js           # Groq API wrapper (fetch-based, no SDK)
├── speech.js          # Web Speech API (read-aloud) wrapper
├── storage.js          # localStorage layer (API key, history, stats)
├── export.js            # Copy / download (.txt, .doc, .pdf) / print / share
└── utils.js               # Shared helpers (word count, SEO score, toasts, etc.)
```

## 🛠️ Tech

- Vanilla JS (ES modules-style IIFEs, no bundler)
- [Groq API](https://console.groq.com/docs) — chat completions endpoint via `fetch()`
- [jsPDF](https://github.com/parallax/jsPDF) (CDN) for PDF export
- Web Speech API (`SpeechSynthesis`) for read-aloud
- `localStorage` for all persistence — no database, no backend

## 🔒 Privacy & Security

- Your API key is stored **only** in your browser's `localStorage`.
- All requests go directly from your browser to Groq's API — there is no intermediary server.
- Because this is a pure frontend app, your API key is technically visible in browser dev tools / network requests. For a production or multi-user deployment, put a lightweight backend proxy in front of the Groq API instead of calling it directly from the client.

## 📄 License

MIT — use it, modify it, ship it.