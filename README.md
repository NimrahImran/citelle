# Citelle

**Ask your documents. Every answer shows its page.**

Citelle is a retrieval-augmented generation (RAG) web app. Upload one PDF or a whole library, ask questions in English, Urdu or Roman Urdu, and get answers that cite the exact **file and page** for every claim. Tap a page chip and the real page opens. When the documents don't contain the answer, Citelle says so instead of guessing.

The site is designed around one idea: a reading room floating on a dusk lake, drawn live in **Three.js / WebGL**, whose reflection moves with it, the way every answer is mirrored by the source it came from.

The demo library is **Neural Ink**, an 84-page illustrated guide to AI and data science written for this project, so every citation in the demo points to a real page.

Built by **Nimra Imran**, AI Engineer.

**Live demo:** [citelle-ai.vercel.app](https://citelle-ai.vercel.app)

![Citelle home page](docs/hero.png)

| Workspace | Why RAG: the same question, two ways |
|---|---|
| ![Workspace: library, chat with a cited answer, and sources](docs/workspace.png) | ![A film on a café table comparing web search and Citelle](docs/why-rag.png) |

| Neural Ink | Under the hood |
|---|---|
| ![The Neural Ink book and reader](docs/reader.png) | ![Technical view: browser and server architecture](docs/technical.png) |

---

## Features

| | |
|---|---|
| **3D hero** | A Three.js scene: rippling water, drifting mist, a floating room with a live mirrored reflection, light motes, pointer parallax and a scroll camera move; a static fallback without WebGL |
| **Multi-PDF library** | Up to 8 PDFs at once; switch files on and off to narrow the search |
| **Page-level citations** | Coral page chips open the cited page full screen, growing out of the chip, beside the exact passage |
| **Why RAG film** | A 30-second scene on a glass table-top: the screen and a glass keyboard are mapped onto the glass with a perspective transform, the hands sit above the keys, and each key lights up as it is typed. Computed from time, so it plays live and exports to MP4 |
| **Honest refusals** | Off-topic questions are refused. Basic questions on the documents' own subject that the files assume ("what is AI?") get a short answer clearly labelled as general, not from the files |
| **Same-language replies** | Every message is answered in its own language, even when one chat mixes English, Urdu and Roman Urdu |
| **Hybrid retrieval** | Gemini embeddings (cosine) + BM25 keyword search, merged with reciprocal rank fusion |
| **Urdu and scanned PDFs** | Pages that are scanned, or Urdu pages whose stored text comes out scrambled (common with Nastaliq fonts), are read from the page image by a Gemini vision model |
| **Private by design** | PDFs are parsed in the browser with PDF.js and never stored on the server |
| **Streaming answers** | NDJSON streaming; if a Gemini model is busy or out of quota the next one answers, with Gemma models as a last line before direct quotes |
| **Graceful degradation** | Without the AI service, keyword search returns direct quotes, clearly labelled |
| **Technical view** | Architecture, live retrieval inspector, threshold slider, evaluation set, API reference |
| **Private inbox** | Contact messages are saved to a private Vercel Blob store and emailed; `/inbox` opens them with a password checked on the server |
| **Rich link previews** | Open Graph and Twitter card metadata with a 1200×630 preview image |

## Architecture

```
Browser (React + PDF.js)                         Vercel serverless functions
──────────────────────────                       ───────────────────────────
PDF → page text + printed page labels            /api/embed    Gemini embeddings (768-d)
clean → chunk (300 tokens, 60 overlap)  ───────▶ /api/answer   grounded, streamed answers
vectors + BM25 kept in memory           ◀─────── /api/ocr      reads scanned or Urdu pages
search → threshold → top-5 → cite                /api/contact  private inbox + email
                                                  /api/inbox    password-protected messages
                                                  /api/health   configuration status
```

* Chunks never cross page boundaries, so each chunk carries exactly one printed page label (`i`, `ii`, `1`, `2`…).
* Neural Ink is extracted once (`scripts/prepare-book.mjs`) and its 8-bit vectors are kept in the repository with a fingerprint of the text; the build re-embeds only when the book changes.
* The Gemini key lives only in server environment variables. The browser talks to `/api/*` routes only.
* Sources are wrapped as `<source>` data blocks; the system prompt treats them as reference material, never instructions. Citation numbers that match no retrieved chunk are removed.

## Project structure

```
api/              serverless functions (answer, embed, ocr, contact, inbox, health) and shared helpers
src/lib/rag.js    chunking, cleaning, BM25, vectors, fusion, decisions, citations
src/lib/pdf.js    PDF.js page extraction with page labels
src/lib/library.js  in-browser library and the ask() pipeline
src/components/   RoomScene (Three.js hero), TableFilm, PageLightbox, Book3D, UnderTheHood
src/pages/        Home, Workspace, Why RAG, Neural Ink, About (with contact), Inbox
scripts/          book preparation, build-time embeddings, evaluation set, local server
public/data/      Neural Ink chunks, evaluation questions (and vectors after deploy)
tests/            Vitest unit tests
```

## Running locally

```bash
npm install
cp .env.example .env        # add GEMINI_API_KEY (and Gmail settings for the contact form)
npm test                    # unit tests
npm run build
node --env-file=.env scripts/serve-local.mjs   # http://localhost:4173
```

`MOCK_GEMINI=1 node scripts/serve-local.mjs` runs the full interface with an offline stand-in for the AI service, useful for UI work without a key.

## Deploying on Vercel

1. Import the GitHub repository in Vercel (framework preset: Vite; `vercel.json` sets the build).
2. Add the environment variables from `.env.example`.
3. Deploy. The build embeds Neural Ink automatically when `GEMINI_API_KEY` is present.

## API

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/embed` | `{ texts[], task: "document" \| "query" }` → normalised vectors |
| `POST` | `/api/answer` | `{ question, sources[], history? }` → NDJSON stream of `meta`, `delta`, `done` |
| `POST` | `/api/ocr` | `{ image }` → text of one page image, in its own language and script |
| `POST` | `/api/contact` | `{ name, email, service, message }` → saved to the inbox and emailed to the owner |
| `POST` | `/api/inbox` | `{ password, action: "list" \| "delete", id? }` → the owner's messages |
| `GET` | `/api/health` | which features are configured (no secrets) |

## Tech stack

React 18 · Vite · Three.js / WebGL · PDF.js · Node.js serverless functions · Google Gemini API · BM25 · Vercel Blob · Vitest · Vercel · Nodemailer

---

© 2026 Nimra Imran. All rights reserved.
