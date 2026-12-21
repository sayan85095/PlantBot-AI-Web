# 🌱 PlantBot AI: Agricultural AI & Plant Disease Detection Platform

**PlantBot AI** is a full-stack smart agriculture web application that combines computer vision leaf disease diagnosis with **Google Gemini AI** and local **Ollama Gemma 3** for multilingual agronomic care advice, **voice typing**, **12-language support**, downloadable **PDF diagnostic reports**, and an **Admin Dashboard**.

---

## 📸 App Screenshots

| Home Page | Disease Detection (Upload & Webcam) |
| :---: | :---: |
| ![Home Page](screenshots/landing.png) | ![Disease Detection](screenshots/detection.png) |

| AI Diagnosis Result & PDF Export | AI Assistant (Chatbot + Voice Typing) |
| :---: | :---: |
| ![Detection Result](screenshots/detection_result.png) | ![AI Assistant Chatbot](screenshots/chatbot.png) |

| Analytics Dashboard | Crop Disease Library |
| :---: | :---: |
| ![Analytics Dashboard](screenshots/dashboard.png) | ![Disease Library](screenshots/library.png) |

| Admin Overview Dashboard |
| :---: |
| ![Admin Overview](screenshots/admin.png) |

> *Tip: After updating the Chatbot Voice Typing UI locally, you can replace `screenshots/chatbot.png` with a fresh screenshot showing the mic button and 12-language voice selector!*

---

## ✨ Key Features

- **Leaf Disease Detection**: Upload photos, drag & drop, try 1-click sample leaves, or capture via **live webcam** (with laptop/desktop camera fallback).
- **AI Agronomic Assistant (Chatbot)**: Powered by **Google Gemini API** with local **Ollama Gemma 3** fallback and offline disease knowledge base (`disease_info.json`).
- **Voice Typing (Web Speech API)**: Speak directly in the AI Assistant input box in **12 languages** with live transcription.
- **12-Language UI Support (`i18next`)**: English, বাংলা (Bengali), हिन्दी (Hindi), தமிழ் (Tamil), తెలుగు (Telugu), मराठी (Marathi), ગુજરાતી (Gujarati), Français, Deutsch, Español, 日本語, العربية.
- **Downloadable PDF Reports**: Export detailed scan reports (plant, disease, confidence, symptoms, causes, treatment, prevention) with `jsPDF`.
- **Interactive 3D Leaf Viewer**: Built with **Three.js** on the landing page.
- **Authentication & Security**: JWT access/refresh tokens, `bcrypt` hashing, **Google OAuth 2.0**, Email OTP (Gmail API / SMTP), and Phone OTP (Twilio / Textbelt).
- **Analytics & Admin Dashboard**: Recharts visualizations, scan history search, user management, block/unblock, and CSV export.

---

## 🏗️ Architecture Overview

```text
React Frontend (Vite + Tailwind CSS v4 + Three.js + i18next)
       │
       │ HTTP / REST API (VITE_API_URL)
       ▼
FastAPI Backend Middleware (Uvicorn + SQLAlchemy)
       │
       ├── 📸 Leaf Vision (Gemini Vision / TensorFlow MobileNetV2 / Heuristic fallback)
       ├── 🗄️ SQLite (local) / PostgreSQL (production)
       └── 🤖 AI Assistant (Google Gemini API → Ollama Gemma 3 → Offline Disease KB)
```

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite 5, Tailwind CSS v4, Framer Motion, Lucide React, Recharts, Three.js, Axios, React Router v6, i18next, jsPDF, `@react-oauth/google`.
- **Backend**: Python 3.11+, FastAPI, Uvicorn, SQLAlchemy, Pydantic, Pillow, NumPy, `google-genai`, `httpx`, `python-jose` (JWT), `bcrypt`, Gmail API (`google-api-python-client`).
- **Deployment**: Docker (multi-stage build), Vercel (Frontend), Render (Backend + PostgreSQL), GitHub Actions (`keep-alive.yml`).

---

## 🚀 Local Setup (Windows)

### 1. Backend Setup
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```
Create `backend/.env`:
```env
SECRET_KEY=your_random_secret_key
FRONTEND_URL=http://localhost:5174
CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://localhost:5175
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=gemma3:1b
```
Start backend:
```powershell
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
API docs: `http://localhost:8000/docs`

### 2. Frontend Setup
```powershell
cd frontend
npm install
```
Create `frontend/.env`:
```env
VITE_API_URL=http://localhost:8000
VITE_GOOGLE_CLIENT_ID=your_google_oauth_web_client_id.apps.googleusercontent.com
```
Start frontend:
```powershell
npm run dev
```
App URL: `http://localhost:5174`

---

## ☁️ Live Deployment

- **Frontend (Vercel)**: Import repo, set **Root Directory** to `frontend`, Framework `Vite`, add `VITE_API_URL` & `VITE_GOOGLE_CLIENT_ID`, and deploy.
- **Backend (Render)**: Create a **Docker Web Service** from this repo, add `SECRET_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `FRONTEND_URL`, `CORS_ORIGINS`, and deploy.
- Add your live Vercel URL to **Google Cloud Console → OAuth Client → Authorised JavaScript origins & redirect URIs**.

---

## 📡 Key API Endpoints

- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `POST /auth/verify-otp`, `GET /auth/me`
- **Detection**: `POST /predict`, `GET /predictions`, `GET /predictions/{id}`, `DELETE /predictions/{id}`
- **AI Chatbot**: `POST /chat`, `GET /chat/history`
- **Knowledge Base & Analytics**: `GET /diseases`, `GET /diseases/{id}`, `GET /dashboard/stats`
- **Admin**: `GET /admin/analytics`, `GET /admin/users`, `PUT /admin/users/{id}/block`
