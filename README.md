# NaturalWrite — Academic Writing Assistant

> **Clear academic writing. Your meaning, preserved.**

NaturalWrite helps researchers, clinicians, and students revise overly formulaic, repetitive, or unclear academic drafts into clear, conventional scientific English while preserving numerical values, citations, scientific terminology, and intended claims.

---

## Architecture

- **Frontend (`frontend/`)**: React, TypeScript, Vite, Tailwind CSS, Lucide Icons, client-side DOCX export (`docx`), optional Supabase Auth & History.
- **Backend (`backend/`)**: Python, FastAPI, modular LLM provider interface (`app/providers/base.py`), Gemini integration (`app/providers/gemini_provider.py`), scientific meaning preservation verifier (`app/services/verifier.py`), and AI expression review (`app/services/expression_review.py`).
- **Database (`supabase/schema.sql`)**: Optional Supabase Postgres table with Row-Level Security (RLS) for synced writing history. Guest mode works without an account using browser storage.

---

## Local Setup

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` and set your Gemini API key:
```env
GEMINI_API_KEY=your_real_gemini_api_key
GEMINI_MODEL=gemini-3-flash-preview
```

Start the API server:
```bash
uvicorn app.main:app --reload --port 8000
```

Run backend tests:
```bash
pytest
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://127.0.0.1:8000` automatically during local development.

### 3. Optional: Supabase Setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `frontend/.env`.

---

## Deployment

### Backend on Render
1. Push this repository to GitHub.
2. In Render, create a new **Web Service** (or use `render.yaml` Blueprint) with Root Directory `backend`.
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Set environment variables: `GEMINI_API_KEY`, `GEMINI_MODEL`, and `CORS_ORIGINS` (your Vercel frontend URL, e.g. `https://naturalwrite.vercel.app`).

### Frontend on Vercel
1. Import the repository in Vercel with Root Directory `frontend`.
2. Framework preset: `Vite`.
3. Set environment variables:
   - `VITE_API_BASE_URL` = your Render backend URL (e.g. `https://naturalwrite-api.onrender.com`)
   - `VITE_SUPABASE_URL` (optional)
   - `VITE_SUPABASE_ANON_KEY` (optional)
4. Deploy.
