# ============================================================================
# app.py -- Flask REST API for Credit Card Fraud Detection
# ============================================================================
# Loads all 3 trained models + scaler on startup. Every prediction runs
# through all models, averages their probabilities (soft voting), and
# returns the ensemble result along with individual model outputs.
# ============================================================================

import os
import io
import json
import traceback

import numpy as np
import pandas as pd
import joblib
from flask import Flask, request, jsonify
from flask_cors import CORS

# ── Setup ────────────────────────────────────────────────────────────────────
app = Flask(__name__)
CORS(app)  # Allow cross-origin requests from the frontend

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "model")

# ── Load Models & Scaler on Startup ──────────────────────────────────────────
print("[*] Loading models...")

try:
    rf_model = joblib.load(os.path.join(MODEL_DIR, "random_forest.pkl"))
    lr_model = joblib.load(os.path.join(MODEL_DIR, "logistic_regression.pkl"))
    xgb_model = joblib.load(os.path.join(MODEL_DIR, "xgboost.pkl"))
    scaler = joblib.load(os.path.join(MODEL_DIR, "scaler.pkl"))
    print("[OK] All models loaded successfully.")
except FileNotFoundError as e:
    print(f"[ERROR] Model file not found: {e}")
    print("    Run 'python train_model.py' first to train and save models.")
    raise

# Ordered dict of models for consistent iteration
MODELS = {
    "random_forest": rf_model,
    "logistic_regression": lr_model,
    "xgboost": xgb_model,
}

# The 30 features the model expects (in order)
FEATURE_COLS = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount"]

# Load model stats for the /api/model-stats endpoint
STATS_PATH = os.path.join(MODEL_DIR, "model_stats.json")
MODEL_STATS = {}
if os.path.exists(STATS_PATH):
    with open(STATS_PATH, "r") as f:
        MODEL_STATS = json.load(f)


# ── Helper: Run Ensemble Prediction ─────────────────────────────────────────
def predict_ensemble(features_df):
    """
    Run all 3 models on the input DataFrame, average their fraud
    probabilities, and return ensemble + individual results.

    Parameters
    ----------
    features_df : pd.DataFrame
        Must contain exactly the 30 feature columns (Time, V1-V28, Amount).
        Amount and Time should be RAW (unscaled) — we scale them here.

    Returns
    -------
    list[dict]  — one result dict per row
    """
    # Scale Amount and Time using the saved scaler
    df = features_df.copy()
    df[["Amount", "Time"]] = scaler.transform(df[["Amount", "Time"]])

    results = []
    # Get probabilities from each model
    model_probas = {}
    for name, model in MODELS.items():
        model_probas[name] = model.predict_proba(df)[:, 1]

    # Ensemble: average probabilities
    ensemble_proba = np.mean(list(model_probas.values()), axis=0)

    for i in range(len(df)):
        prob = float(ensemble_proba[i])
        results.append({
            "ensemble_probability": round(prob, 6),
            "prediction": "FRAUD" if prob >= 0.5 else "LEGITIMATE",
            "model_probabilities": {
                name: round(float(model_probas[name][i]), 6)
                for name in MODELS
            },
        })

    return results


# ── Routes ───────────────────────────────────────────────────────────────────

@app.route("/api/health", methods=["GET"])
def health():
    """Health check endpoint."""
    return jsonify({"status": "ok", "models_loaded": len(MODELS)})


@app.route("/api/model-stats", methods=["GET"])
def model_stats():
    """Return training metrics for all models + ensemble."""
    if not MODEL_STATS:
        return jsonify({"error": "Model stats not available. Train models first."}), 404
    return jsonify(MODEL_STATS)


@app.route("/api/predict", methods=["POST"])
def predict():
    """
    Single-transaction prediction.

    Expects JSON body with transaction fields. Missing V-features default to 0.
    Required: at least 'Amount'.
    """
    try:
        data = request.get_json(force=True)
        if data is None:
            return jsonify({"error": "Invalid JSON body."}), 400

        # Build feature row — default missing features to 0
        row = {}
        for col in FEATURE_COLS:
            val = data.get(col, data.get(col.lower(), 0))
            try:
                row[col] = float(val)
            except (TypeError, ValueError):
                return jsonify({"error": f"Invalid value for '{col}': {val}"}), 400

        df = pd.DataFrame([row], columns=FEATURE_COLS)
        result = predict_ensemble(df)[0]
        return jsonify(result)

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@app.route("/api/predict-csv", methods=["POST"])
def predict_csv():
    """
    Bulk prediction via CSV upload.

    Expects a multipart file upload with key 'file'.
    The CSV must contain 'Amount' at minimum; missing V-features default to 0.
    """
    try:
        if "file" not in request.files:
            return jsonify({"error": "No file uploaded. Use key 'file'."}), 400

        file = request.files["file"]
        if file.filename == "":
            return jsonify({"error": "Empty filename."}), 400

        # Read CSV
        try:
            content = file.read().decode("utf-8")
            upload_df = pd.read_csv(io.StringIO(content))
        except Exception:
            return jsonify({"error": "Could not parse CSV file."}), 400

        # Ensure we have the required columns, fill missing ones with 0
        for col in FEATURE_COLS:
            if col not in upload_df.columns:
                # Try lowercase match
                lower_match = [c for c in upload_df.columns if c.lower() == col.lower()]
                if lower_match:
                    upload_df.rename(columns={lower_match[0]: col}, inplace=True)
                else:
                    upload_df[col] = 0.0

        features_df = upload_df[FEATURE_COLS].astype(float)
        predictions = predict_ensemble(features_df)

        # Add row numbers and amount to results
        for i, pred in enumerate(predictions):
            pred["row"] = i + 1
            pred["amount"] = float(upload_df.iloc[i].get("Amount", upload_df.iloc[i].get("amount", 0)))

        # Summary statistics
        fraud_count = sum(1 for p in predictions if p["prediction"] == "FRAUD")
        total = len(predictions)
        avg_confidence = np.mean([p["ensemble_probability"] for p in predictions])

        return jsonify({
            "predictions": predictions,
            "summary": {
                "total": total,
                "fraud_count": fraud_count,
                "legitimate_count": total - fraud_count,
                "fraud_percentage": round((fraud_count / total) * 100, 2) if total > 0 else 0,
                "avg_ensemble_confidence": round(float(avg_confidence), 6),
            },
        })

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


# ── Main ─────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("\n" + "=" * 50)
    print("  FraudShield API — http://localhost:5000")
    print("=" * 50 + "\n")
    app.run(host="0.0.0.0", port=5000, debug=True)
