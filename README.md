# Agro-AI

Landing page with RAG chatbot, auth, and admin knowledge base.

## Full stack (Backend + Frontend integrated)

**Option A – One command (from project root):**
```bash
npm run dev
```
Starts both backend and frontend. Open **http://localhost:5173** in your browser (use **http**, not https, to avoid “This site can’t provide a secure connection” / ERR_SSL_PROTOCOL_ERROR).

**Option B – Two terminals:**
1. **Backend:** `cd backend` → `npm run dev`
2. **Frontend:** `cd Agro-Assistant` → `npm run dev`  
   Then open **http://localhost:5173** (http, not https)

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

## Sign in with Facebook (OAuth – seamless & secure)

Facebook login uses **OAuth 2.0 redirect flow** (no SDK on the page), so it works with normal **npm run dev** over **http** and is secure.

**1. Create a Facebook App (if you don’t have one)**  
- Go to [developers.facebook.com](https://developers.facebook.com/) → **My Apps** → **Create App** → **Consumer**.  
- After creation, open the app → **Facebook Login** → **Settings** (under “Facebook Login” in the left menu).

**2. Configure Facebook Login**  
- Under **Valid OAuth Redirect URIs** add exactly:  
  `http://localhost:5000/api/auth/facebook/callback`  
- Save changes.

**3. Get credentials**  
- **App ID** and **App Secret** are in the app dashboard (Settings → Basic). Use **App Secret** (click “Show”).

**4. Add to backend `.env`**  
In `backend/.env` add (use the exact names):

```env
FACEBOOK_APP_ID=your-app-id-number
FACEBOOK_APP_SECRET=your-app-secret
```

Restart the backend (`npm run dev` in `backend`). The startup log will show Facebook OAuth as enabled when these are set. Users can then use **Sign in with Facebook** on the login/signup page for a seamless, secure login.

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
