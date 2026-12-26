# Neuro-Symmetry

Neuro-Symmetry is a learning project for facial-symmetry analysis. It includes:

- a browser frontend;
- a FastAPI backend for the single-clinician account and patient/session records;
- a single Jupyter notebook for data preparation, feature extraction, training, evaluation, and browser-model export;
- prebuilt runtime models used by the frontend.

This project is an educational prototype, not a clinically validated diagnosis tool.

## Requirements

- Python 3.12
- PostgreSQL (optional; SQLite is used by default)
- Redis (optional; the backend has an in-memory fallback)

## Setup

```powershell
python -m pip install -r requirements.txt
copy app\.env.example app\.env
```

Edit `app\.env` and set the required doctor credentials and `JWT_SECRET_KEY`. Do not commit `app\.env`.

## Run

From the project root:

```powershell
uvicorn app.src.main:app --host 127.0.0.1 --port 8001
python frontend\server.py
```

Open `http://localhost:5500`. The presentation is available at `http://localhost:5500/presentation.html`.

On Windows, `start.bat` can start the backend and frontend after `app\.env` is configured.

## Model notebook

Open [notebooks/facial_asymmetry_full.ipynb](notebooks/facial_asymmetry_full.ipynb). It contains the complete model-building workflow.

The notebook uses the YFP dataset and writes browser-ready model JSON under `models/`. Dataset licensing and Kaggle credentials apply. A Kaggle account/API setup may be required.

## Project folders

- `notebooks/`: model-building notebook
- `frontend/`: browser interface
- `app/`: FastAPI backend
- `models/`: frontend runtime models
- `data/yfp/`: restored YFP training images and labels
- `data/`: additional local image/label inputs
- `download_yfp.py`: dataset download helper used by the notebook
- `requirements.txt`: Python dependencies
