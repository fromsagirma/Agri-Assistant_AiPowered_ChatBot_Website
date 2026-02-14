# Agro-AI

Landing page with RAG chatbot, auth, and admin knowledge base.

## Full stack (Backend + Frontend integrated)

**Option A – One command (from project root):**
```bash
npm run dev
```
Starts both backend and frontend. Open **http://localhost:5173** in your browser.

**Option B – Two terminals:**
1. **Backend:** `cd backend` → `npm run dev`
2. **Frontend:** `cd Agro-Assistant` → `npm run dev`  
   Then open **http://localhost:5173**

## Setup

- **Backend:** Copy `backend/.env.example` to `backend/.env` and set:
  - `MONGO_URI`, `JWT_SECRET` (required)
  - `GEMINI_API_KEY` (required for chat and RAG) — get a free key at [Google AI Studio](https://aistudio.google.com/apikey)
- **Frontend:** Uses Vite proxy to backend; no extra config needed in dev.

The app uses **Gemini 2.5 Flash** for chat and **text-embedding-004** for document embeddings (RAG).

## URLs

| Service  | URL                     |
|----------|-------------------------|
| App (UI) | http://localhost:5173   |
| API      | http://localhost:5000   |

## Pushing to GitHub

From the project root:

```bash
git init
git remote add origin https://github.com/YOUR_USERNAME/Agro-AI.git
git add .
git commit -m "feat: initial commit - Agro Assistant full stack (React, Express, RAG, Gemini)"
git branch -M main
git push -u origin main
```

See **GITHUB.md** for detailed steps and commit message conventions.
