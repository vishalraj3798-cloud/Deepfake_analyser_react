# Deepfake Analyser (React + Vite)

React port of the one-page Deepfake Analyser. The backend (`api/analyze.js`) is the same logic as before.

## Setup
1. `api/analyze.js` is included (key rotation + model fallback + retries). If your deployed version differs, keep yours.
2. `npm install`
3. `vercel dev` to run the frontend and the `/api` function together (plain `npm run dev` shows the UI only; the AI call needs the function).
4. Environment variables: `DEEPFAKE_ANALYSER`, `DEEPFAKE_ANALYSER_2`, `DEEPFAKE_ANALYSER_3` (Vercel settings, or a local `.env`).

## Deploy
Push to GitHub and import in Vercel. It detects Vite (build `npm run build`, output `dist`) and deploys `api/` as serverless functions.
Do not add `"type": "module"` to package.json: `api/analyze.js` uses `module.exports`.

## Structure
- `src/App.jsx` – app state (jobs), image pipeline, hash view switching
- `src/components/` – Header, ScanPage (drop zone + cards + how it works), ScanResult, Gauge, Actions, HistoryPage, SharePage
- `src/lib/` – api, image + EXIF, storage, share links, PNG report, reverse search, constants
- `src/hooks.js` – `useHash` (tiny router); `src/toast.jsx` – toast context
- `src/styles.css` – same design as before
