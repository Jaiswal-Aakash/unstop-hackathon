# Drift — Mood → Motion

**Live:** PASTE_YOUR_LIVE_URL_HERE

Type a feeling. Gemini returns colour, motion, and sound parameters. The page paints a live scene in the browser.

---

## How to run

You need **Node.js 20+** and a **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey).

```bash
cd mood-to-motion
npm install
cp .env.example .env.local
```

Open `.env.local` and set:

```
VITE_GEMINI_KEY=your_key_here
```

Start the app:

```bash
npm run dev
```

Open **http://localhost:5176/**

Type a prompt or tap a chip (for example `rainy Tokyo night`). Wait for the top bar to finish; the scene and sound will change.

Without a key the app still runs using an on-device sketch of the prompt.

---

## Other commands

```bash
npm run build    # production build → dist/
npm run preview  # serve that build locally
```

Do not commit `.env.local`. For a public host (Vercel, etc.), add `VITE_GEMINI_KEY` as an environment variable, then paste the public URL at the top of this file.
