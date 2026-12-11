# Credit card fraud detection

A single-page transaction analysis tool built with React, Vite, Tailwind CSS, and FastAPI. It compares three trained fraud classifiers using real holdout data from Kaggle’s [Credit Card Fraud Detection Dataset 2023](https://www.kaggle.com/datasets/nelgiriyewithana/credit-card-fraud-detection-dataset-2023?utm_source=chatgpt.com). No account or login is required.

## What’s included

- **Dashboard summary:** recorded predictions and flagged transaction counts, shown after predictions are made.
- **Fraud detection:** real sample transactions, selectable model, drag-and-drop CSV screening, validation, result table, and CSV export. The UI never asks users to enter anonymized PCA fields.
- **Model comparison:** accuracy, precision, recall, F1, ROC-AUC, PR-AUC, confusion matrices, and visual comparison on the same holdout set.
- **History:** searchable, persistent prediction history and export.
- **API:** health, dashboard, metrics, samples, single prediction, batch prediction, and history endpoints. Data is local by default.

Inputs are V1–V28 and Amount. The dataset’s `id` is excluded. `Class` is never used as a prediction feature. A CSV may include `id` or `Class`; both are ignored.

## Requirements

- Python 3.11+
- Node.js 20+
- Network access for dependency installation and the public Kaggle download

## Setup (PowerShell)

From the project folder:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements.txt
python backend\download_data.py
python backend\train.py
```

Training performs EDA, checks missing values and exact duplicates, drops invalid/duplicate records if any, uses a stratified 80:20 split, fits StandardScaler only inside each training pipeline, and does not use SMOTE. It writes the evaluation report and sample records to `backend/artifacts/` and saves the three Joblib pipelines there. Raw data, models, and prediction history are excluded from Git.

Run the backend and frontend in separate terminals:

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn backend.app.main:app --reload --host 127.0.0.1 --port 8000
```

```powershell
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally http://localhost:5173). API URL defaults to `http://localhost:8000`; override using `VITE_API_URL` in `frontend/.env.local`. For a non-local frontend origin, set `CORS_ORIGINS` to a comma-separated list of trusted origins.

## CSV upload format

Provide all 29 inputs: `V1,V2,…,V28,Amount`. Numeric finite values are required; Amount must be non-negative. Optional `id` and `Class` columns are ignored. UTF-8 CSV, maximum 12 MB and 10,000 rows. Download a starter file in the app. Downloaded results contain row number, amount, predicted status, fraud probability, selected model, and time.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API and model readiness |
| GET | `/dashboard` | Prediction activity counts and chart series |
| GET | `/model-metrics` | EDA summary and real holdout metrics |
| GET | `/sample-transactions` | Real holdout examples (PCA values stay out of the UI) |
| POST | `/predict` | One transaction (`Amount`, `features` V1–V28, `model`) |
| POST | `/predict-batch?model=random_forest` | Multipart CSV batch |
| GET | `/history?q=fraud` | Search saved prediction history |

The API listens on localhost for development. It has no authentication and should not be exposed to public networks as-is.

## Training results

Metrics are generated from the downloaded dataset and stored with model artifacts. Run `python backend/train.py` to reproduce them in your environment. The Kaggle 2023 dataset is balanced, so class-weight adjustments and SMOTE are not applied by default. This dataset’s results describe its holdout data; they are not a guarantee of real-world production performance.

## Project layout

```
backend/       FastAPI app, downloader, training pipeline, requirements
frontend/      React, TypeScript, Vite and Tailwind
backend/artifacts/  Generated models, EDA report and metrics (gitignored)
data/raw/      Downloaded Kaggle CSV (gitignored)
```
