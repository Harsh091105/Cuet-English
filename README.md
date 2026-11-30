# CUET UG English Preparation Platform (SRCC Target)

A dedicated **CUET UG English (Code 101) Only** preparation platform engineered around the learning cycle:

> **Learn → Practise → Test → Analyse → Revise → Improve**

Built under a **Strict Official-PYQ-Only Question Bank Policy**:
- **Zero AI-generated, sample, predicted, or fabricated questions** are seeded or mixed into tests.
- Chapters without imported official papers honestly display **"No verified PYQs available yet."**
- Detailed teaching explanations are automatically generated (or enhanced via optional Gemini/OpenAI API keys in `.env`) **without modifying any official question or official NTA answer key**.

---

## Core Modules Included

1. **Personalised Student Dashboard** — Overall progress, live English accuracy, attempts, study streak, practice time, weekly Recharts graph, data-backed daily recommendation, and 9 quick-access modules.
2. **55 Complete English Syllabus Chapters** — 44 Grammar & Literary Device chapters (Parts A–D) + 10 Vocabulary categories + Reading Comprehension, each with an 8-tab workspace (`Learn Concepts`, `Rules & Examples`, `Year-Wise PYQs`, `Topic-wise Practice`, `Chapter Mock Test`, `My Performance`, `My Mistakes`, `Revision`).
3. **MKVS / Screenshot-Authentic CBT Simulator** — Live countdown timer, `+5 / -1` configurable marking, 5-state Question Status Palette (`Not Visited`, `Not Answered`, `Attempted`, `Marked for Review`, `Attempted & Marked`), `Save & Next`, `Clear`, `Save & Mark for Review`, `Mark for Review & Next`, `Back`/`Next`, Pause/Resume, server-persisted progress across refreshes, and auto-submit on timer expiration.
4. **Vocabulary Intelligence & Spaced Repetition** — All 10 categories, real PYQ repetition counts computed strictly from imported official PYQs, and SM-2 spaced-repetition flashcards.
5. **Centralised PYQ Vault & Frequency Analyzer** — Filter by year (2022–2026), chapter, category, difficulty, status, and bookmark; view real concept & word repetition trends.
6. **Mistake Notebook** — Automatically stores wrong answers and requires **3 consecutive correct revisions** before marking a question Mastered.
7. **Performance Analytics, Daily Study Plan, SRCC Target Tracker & AI English Tutor** — Real Recharts visualizations, Class 12 daily task checklist, transparent SRCC admissions checklist, and Gemini/OpenAI `.env` integration with an honest Offline Rule & Syllabus Tutor fallback.
8. **Admin Official PYQ Bulk Importer** — Supports Official NTA Question Paper + Answer Key PDFs, CSV, JSON, or files dropped into `pyq-imports/`, with chapter auto-classification, duplicate SHA-256 detection, and automatic explanation generation.

---

## Quick Setup & Commands

### 1. Environment Variables
Edit `.env` (and `server/.env` if customizing database):
- `DATABASE_URL="file:./dev.db"` (SQLite default; change to a `postgresql://...` URL in `prisma/schema.prisma` + `.env` for PostgreSQL/Supabase)
- `JWT_SECRET` — change to a secure random secret before production deployment
- `GEMINI_API_KEY` or `OPENAI_API_KEY` — optional; enables live LLM tutoring and explanation generation

### 2. Initialize & Seed Database
```bash
npm.cmd --prefix server run db:generate
npm.cmd --prefix server run db:push
npm.cmd --prefix server run db:seed
```

### 3. Run in Development
```bash
npm.cmd run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`

### 4. Production Build & Start
```bash
npm.cmd run build
npm.cmd start
```

### 5. Default Starter Accounts
- **Student (Harsh):** `harsh@cuetprep.in` / `cuet2026`
- **Admin (PYQ Content & Importer):** `admin@cuetprep.in` / `admin2026`

### 6. Automated Tests
```bash
npm.cmd test
```
