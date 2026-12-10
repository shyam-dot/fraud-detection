from __future__ import annotations
import csv, io, json, os, sqlite3
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal
from uuid import uuid4
import joblib, numpy as np, pandas as pd
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, field_validator

ROOT = Path(__file__).resolve().parents[2]
ARTIFACTS = Path(os.getenv("FRAUD_ARTIFACTS_DIR", ROOT / "backend/artifacts"))
DB_PATH = Path(os.getenv("FRAUD_DB_PATH", ROOT / "backend/fraud_history.sqlite3"))
FEATURES = [f"V{i}" for i in range(1, 29)] + ["Amount"]
MODEL_NAMES = {
    "logistic_regression": "Logistic Regression",
    "random_forest": "Random Forest",
    "xgboost": "XGBoost",
}
MAX_UPLOAD_BYTES = 12 * 1024 * 1024
MAX_BATCH_ROWS = 10000


class Transaction(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)
    amount: float = Field(alias="Amount", ge=0, allow_inf_nan=False)
    features: dict[str, float]
    model: Literal["logistic_regression", "random_forest", "xgboost"] = "random_forest"

    @field_validator("features")
    @classmethod
    def exact_finite_features(cls, value):
        expected = {f"V{i}" for i in range(1, 29)}
        if set(value) != expected:
            missing = sorted(expected - set(value))
            extra = sorted(set(value) - expected)
            raise ValueError(
                f"Provide exactly V1–V28. Missing: {missing}; unexpected: {extra}"
            )
        if not all(np.isfinite(float(v)) for v in value.values()):
            raise ValueError("All feature values must be finite numbers.")
        return value

    def frame(self):
        return pd.DataFrame(
            [{**self.features, "Amount": self.amount}], columns=FEATURES
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    models = {}
    for name in MODEL_NAMES:
        file = ARTIFACTS / f"{name}.joblib"
        if file.exists():
            models[name] = joblib.load(file)
    app.state.models = models
    metrics_path = ARTIFACTS / "model_metrics.json"
    app.state.metrics = (
        json.loads(metrics_path.read_text(encoding="utf-8"))
        if metrics_path.exists()
        else None
    )
    samples_path = ARTIFACTS / "sample_transactions.json"
    app.state.samples = (
        json.loads(samples_path.read_text(encoding="utf-8"))
        if samples_path.exists()
        else []
    )
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as db:
        db.execute(
            """CREATE TABLE IF NOT EXISTS predictions (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, amount REAL NOT NULL, model TEXT NOT NULL, fraud_probability REAL NOT NULL, prediction INTEGER NOT NULL, source TEXT NOT NULL)"""
        )
        db.commit()
    yield


app = FastAPI(
    title="Clearline Fraud Intelligence API", version="1.0.0", lifespan=lifespan
)
origins = os.getenv(
    "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[x.strip() for x in origins if x.strip()],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def db_rows(query, params=()):
    with sqlite3.connect(DB_PATH) as db:
        db.row_factory = sqlite3.Row
        return [dict(x) for x in db.execute(query, params).fetchall()]


def save_prediction(amount, model, prob, source):
    now = datetime.now(timezone.utc).isoformat()
    item = {
        "id": str(uuid4()),
        "created_at": now,
        "amount": float(amount),
        "model": model,
        "fraud_probability": float(prob),
        "prediction": int(prob >= 0.5),
        "source": source,
    }
    with sqlite3.connect(DB_PATH) as db:
        db.execute(
            "INSERT INTO predictions VALUES(?,?,?,?,?,?,?)",
            (
                item["id"],
                item["created_at"],
                item["amount"],
                item["model"],
                item["fraud_probability"],
                item["prediction"],
                item["source"],
            ),
        )
    return item


def predict_one(features, amount, model, source):
    if model not in app.state.models:
        raise HTTPException(
            503, detail="Models are not trained yet. Follow the README training steps."
        )
    frame = pd.DataFrame([{**features, "Amount": amount}], columns=FEATURES)
    prob = float(app.state.models[model].predict_proba(frame)[0, 1])
    stored = save_prediction(amount, model, prob, source)
    return {
        "id": stored["id"],
        "status": "Fraud" if prob >= 0.5 else "Legitimate",
        "prediction": stored["prediction"],
        "fraud_probability": prob,
        "amount": float(amount),
        "model": model,
        "model_name": MODEL_NAMES[model],
        "created_at": stored["created_at"],
    }


@app.get("/health")
def health():
    return {
        "status": "ok" if len(app.state.models) == 3 else "needs_training",
        "models_loaded": len(app.state.models),
        "model_ready": len(app.state.models) == 3,
    }


@app.get("/model-metrics")
def model_metrics():
    if not app.state.metrics:
        raise HTTPException(
            503, detail="Model metrics are not available. Train the models first."
        )
    return app.state.metrics


@app.get("/sample-transactions")
def sample_transactions():
    if not app.state.samples:
        raise HTTPException(
            503, detail="Sample transactions are not available. Train the models first."
        )
    # PCA values are returned for model requests, but are not rendered to ordinary users.
    return [
        {
            "sample_id": s["sample_id"],
            "amount": s["amount"],
            "features": {k: v for k, v in s["features"].items() if k in FEATURES[:-1]},
        }
        for s in app.state.samples
    ]


@app.get("/dashboard")
def dashboard():
    rows = db_rows(
        "SELECT prediction,amount,created_at,model FROM predictions ORDER BY created_at DESC"
    )
    total = len(rows)
    fraud = sum(x["prediction"] for x in rows)
    today = datetime.now(timezone.utc).date().isoformat()
    by_day = {}
    for offset in range(6, -1, -1):
        day = (datetime.now(timezone.utc).date() - timedelta(days=offset)).isoformat()
        by_day[day] = {"date": day, "fraud": 0, "legitimate": 0}
    for row in rows:
        day = row["created_at"][:10]
        if day in by_day:
            by_day[day]["fraud" if row["prediction"] else "legitimate"] += 1
    counts = {k: sum(1 for r in rows if r["model"] == k) for k in MODEL_NAMES}
    return {
        "total_analysed": total,
        "legitimate": total - fraud,
        "fraudulent": fraud,
        "fraud_rate": (fraud / total if total else 0),
        "flagged_amount": sum(r["amount"] for r in rows if r["prediction"]),
        "today_analysed": sum(1 for r in rows if r["created_at"][:10] == today),
        "weekly_activity": list(by_day.values()),
        "model_usage": counts,
        "recent": rows[:6],
    }


@app.get("/history")
def history(
    q: str | None = Query(default=None, max_length=100),
    limit: int = Query(default=500, ge=1, le=2000),
):
    rows = db_rows(
        "SELECT * FROM predictions ORDER BY created_at DESC LIMIT ?", (limit,)
    )
    if q:
        needle = q.casefold()
        rows = [
            r
            for r in rows
            if needle in r["model"].casefold()
            or needle in ("Fraud" if r["prediction"] else "Legitimate").casefold()
            or needle in str(r["amount"])
            or needle in r["created_at"].casefold()
        ]
    return {"items": rows, "total": len(rows)}


@app.post("/predict")
def predict(body: Transaction):
    return predict_one(body.features, body.amount, body.model, "single")


@app.post("/predict-batch")
async def predict_batch(
    file: UploadFile = File(...),
    model: Literal["logistic_regression", "random_forest", "xgboost"] = "random_forest",
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(400, detail="Upload a .csv file.")
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, detail="CSV exceeds the 12 MB upload limit.")
    try:
        text = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))
        headers = reader.fieldnames or []
        missing = [h for h in FEATURES if h not in headers]
        if missing:
            raise HTTPException(
                422, detail=f'Missing required columns: {", ".join(missing)}'
            )
        rows = []
        for index, row in enumerate(reader, start=1):
            if index > MAX_BATCH_ROWS:
                raise HTTPException(
                    413, detail=f"Batch exceeds {MAX_BATCH_ROWS:,} rows."
                )
            if not row or all(v is None or not str(v).strip() for v in row.values()):
                continue
            try:
                amount = float(row["Amount"])
                values = {k: float(row[k]) for k in FEATURES[:-1]}
                if (
                    amount < 0
                    or not np.isfinite(amount)
                    or not all(np.isfinite(v) for v in values.values())
                ):
                    raise ValueError()
            except (ValueError, TypeError, KeyError):
                raise HTTPException(
                    422,
                    detail=f"Row {index} has a missing, nonnumeric, nonfinite or negative Amount value.",
                )
            rows.append((index, amount, values))
        if not rows:
            raise HTTPException(422, detail="The CSV has no transaction rows.")
        # Validate the complete upload before writing any prediction history.
        results = []
        for index, amount, values in rows:
            item = predict_one(values, amount, model, "batch")
            item["row_number"] = index
            results.append(item)
    except UnicodeDecodeError:
        raise HTTPException(400, detail="CSV must be UTF-8 encoded.")
    finally:
        await file.close()
    fraud = sum(x["prediction"] for x in results)
    return {
        "items": results,
        "summary": {
            "total": len(results),
            "fraudulent": fraud,
            "legitimate": len(results) - fraud,
            "fraud_rate": fraud / len(results),
        },
    }
