# PC Forge

PC Forge is a full-stack PC build planning application. It provides a React/Vite interface for selecting components, analyzing workloads, visualizing a PC build, saving builds, and generating build reports. The API is powered by Django REST Framework.

## Project structure

- `frontend/` — React + Vite client
- `backend/` — Django project configuration
- `core/` — Django application, API views, models, serializers, and optimization logic
- `manage.py` — Django command-line entry point
- `requirements.txt` — Python dependencies

## Requirements

- Python 3.10 or newer
- Node.js 18 or newer
- npm

## Run the backend

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

The API runs at `http://127.0.0.1:8000/`.

## Run the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually `http://localhost:5173/`.

## Build for production

```powershell
cd frontend
npm run build
```

The generated `frontend/dist/` directory is ignored by Git because it can be recreated with the build command.

## GitHub upload

Do not commit `venv/`, `frontend/node_modules/`, `frontend/dist/`, `.env`, or `db.sqlite3`. These are excluded by the root `.gitignore`. Keep secrets in environment variables and use `.env.example` as a template.

```powershell
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```
