# Drift — Mood → Motion

**Live:** [https://unstop-hackathon-eight.vercel.app/](https://unstop-hackathon-eight.vercel.app/)

**Source:** [https://github.com/Jaiswal-Aakash/unstop-hackathon](https://github.com/Jaiswal-Aakash/unstop-hackathon)

Type a feeling. Gemini returns colour, motion, and sound parameters. The page paints a live scene in the browser.

---

## How to run

You need **Node.js 20+** and a **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/Jaiswal-Aakash/unstop-hackathon.git
cd unstop-hackathon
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

## Deploy on Vercel

From this repo (project files are at the **root**, not inside a subfolder):

```bash
cd unstop-hackathon
npx vercel login
npx vercel env add VITE_GEMINI_KEY
npx vercel --prod
```

When `env add` asks which environments, choose **Production** (and Preview if you want). Paste your Gemini key. Vite bakes `VITE_` keys in at **build** time, so the env must exist before `--prod`.

Vercel prints a URL like `https://something.vercel.app`. This project’s live URL is at the top of this file.

---

## Other commands

```bash
npm run build    # production build → dist/
npm run preview  # serve that build locally
```

Do not commit `.env.local`.
