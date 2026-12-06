# AI Learning Platform - Setup Guide

## Prerequisites

Install:

- Git
- Node.js (LTS)
- Python 3.12+
- VS Code

## 1. Clone Repository

git clone https://github.com/rutuja-y/ai-learning-platform.git

cd ai-learning-platform

## 2. Switch to Development Branch

git switch develop

git pull origin develop

## 3. Frontend Setup

cd frontend

npm install

npm run dev

Frontend: http://localhost:3000

## 4. Backend Setup

Open another terminal:

cd backend

python -m venv .venv

Activate virtual environment:

Windows:
.venv\Scripts\Activate.ps1

macOS/Linux:
source .venv/bin/activate

Install dependencies:

pip install -r requirements.txt

Run backend:

uvicorn app.main:app --reload

Backend: http://127.0.0.1:8000

API documentation:
http://127.0.0.1:8000/docs

## Important

- Never commit .env files.
- Never commit .venv or node_modules.
- Always work on your own feature branch.
- Never directly push to main or develop.
- Create a Pull Request into develop.
