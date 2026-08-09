# ============================================================================
# train_model.py -- Credit Card Fraud Detection: Multi-Model Training Pipeline
# ============================================================================
# This script loads the Kaggle credit card fraud dataset, handles class
# imbalance with SMOTE, trains three classifiers (Random Forest, Logistic
# Regression, XGBoost), evaluates each individually, builds a soft-voting
# ensemble by averaging predicted probabilities, and saves everything to disk.
# ============================================================================

import os
import json
import warnings
import numpy as np
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    classification_report,
)
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from xgboost import XGBClassifier
from imblearn.over_sampling import SMOTE

warnings.filterwarnings("ignore")

# ── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(BASE_DIR)
DATA_PATH = os.path.join(PROJECT_DIR, "data", "creditcard.csv")

# Check alternate location (root of project)
if not os.path.exists(DATA_PATH):
    alt_path = os.path.join(PROJECT_DIR, "creditcard.csv")
    if os.path.exists(alt_path):
        DATA_PATH = alt_path
    else:
        raise FileNotFoundError(
            f"Dataset not found. Place creditcard.csv in data/ or project root.\n"
            f"Checked: {DATA_PATH}\n"
            f"Checked: {alt_path}"
        )

MODEL_DIR = os.path.join(BASE_DIR, "model")
os.makedirs(MODEL_DIR, exist_ok=True)


# ── 1. Load Data ─────────────────────────────────────────────────────────────
print("=" * 70)
print("  CREDIT CARD FRAUD DETECTION -- TRAINING PIPELINE")
print("=" * 70)

print("\n[1/7] Loading dataset...")
df = pd.read_csv(DATA_PATH)
print(f"  -> Shape: {df.shape}")
print(f"  -> Fraud cases: {df['Class'].sum()} / {len(df)}  "
      f"({df['Class'].mean() * 100:.3f}%)")


# ── 2. Feature Engineering & Scaling ─────────────────────────────────────────
print("\n[2/7] Scaling 'Amount' and 'Time' features...")

scaler = StandardScaler()
df["Amount"] = scaler.fit_transform(df[["Amount"]])
df["Time"] = scaler.fit_transform(df[["Time"]])

# Separate features and labels
X = df.drop("Class", axis=1)
y = df["Class"]

# Save the scaler (fitted on Amount only for prediction; we'll re-fit a
# dedicated scaler on the two columns for the API to use)
api_scaler = StandardScaler()
raw_df = pd.read_csv(DATA_PATH)
api_scaler.fit(raw_df[["Amount", "Time"]])
joblib.dump(api_scaler, os.path.join(MODEL_DIR, "scaler.pkl"))
print("  -> Scaler saved to model/scaler.pkl")


# ── 3. Train / Test Split ────────────────────────────────────────────────────
print("\n[3/7] Splitting data (80/20, stratified)...")
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"  -> Train: {X_train.shape[0]}  |  Test: {X_test.shape[0]}")


# ── 4. Handle Class Imbalance with SMOTE ─────────────────────────────────────
print("\n[4/7] Applying SMOTE to balance training set...")
smote = SMOTE(random_state=42)
X_train_res, y_train_res = smote.fit_resample(X_train, y_train)
print(f"  -> Resampled train size: {X_train_res.shape[0]}")
print(f"  -> Class distribution: {dict(pd.Series(y_train_res).value_counts())}")


# ── 5. Train Models ──────────────────────────────────────────────────────────
print("\n[5/7] Training models...")

models = {
    "Random Forest": RandomForestClassifier(
        n_estimators=100, random_state=42, n_jobs=-1, max_depth=20
    ),
    "Logistic Regression": LogisticRegression(
        max_iter=1000, random_state=42, solver="lbfgs"
    ),
    "XGBoost": XGBClassifier(
        n_estimators=100,
        max_depth=6,
        learning_rate=0.1,
        random_state=42,
        use_label_encoder=False,
        eval_metric="logloss",
    ),
}

# File-safe model names for saving
save_names = {
    "Random Forest": "random_forest",
    "Logistic Regression": "logistic_regression",
    "XGBoost": "xgboost",
}

trained_models = {}
for name, model in models.items():
    print(f"  Training {name}...", end=" ", flush=True)
    model.fit(X_train_res, y_train_res)
    trained_models[name] = model
    # Save to disk
    path = os.path.join(MODEL_DIR, f"{save_names[name]}.pkl")
    joblib.dump(model, path)
    print(f"[OK]  (saved -> model/{save_names[name]}.pkl)")


# ── 6. Evaluate Each Model + Ensemble ────────────────────────────────────────
print("\n[6/7] Evaluating models on test set...\n")

all_stats = {}
all_probas = {}

for name, model in trained_models.items():
    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]
    all_probas[name] = y_proba

    acc = accuracy_score(y_test, y_pred)
    prec = precision_score(y_test, y_pred, zero_division=0)
    rec = recall_score(y_test, y_pred, zero_division=0)
    f1 = f1_score(y_test, y_pred, zero_division=0)
    roc = roc_auc_score(y_test, y_proba)
    pr_auc = average_precision_score(y_test, y_proba)
    cm = confusion_matrix(y_test, y_pred)

    all_stats[name] = {
        "accuracy": round(acc, 6),
        "precision": round(prec, 6),
        "recall": round(rec, 6),
        "f1_score": round(f1, 6),
        "roc_auc": round(roc, 6),
        "pr_auc": round(pr_auc, 6),
        "confusion_matrix": cm.tolist(),
    }

    print(f"  -- {name} --")
    print(f"  Accuracy : {acc:.6f}")
    print(f"  Precision: {prec:.6f}")
    print(f"  Recall   : {rec:.6f}")
    print(f"  F1 Score : {f1:.6f}")
    print(f"  ROC-AUC  : {roc:.6f}")
    print(f"  PR-AUC   : {pr_auc:.6f}")
    print(f"  Confusion Matrix:\n  {cm}\n")
    print(classification_report(y_test, y_pred, target_names=["Legit", "Fraud"]))
    print()

# ── Ensemble (Soft Voting — Probability Average) ────────────────────────────
print("  -- * Ensemble (Average of 3 Models) --")

ensemble_proba = np.mean(list(all_probas.values()), axis=0)
ensemble_pred = (ensemble_proba >= 0.5).astype(int)

ens_acc = accuracy_score(y_test, ensemble_pred)
ens_prec = precision_score(y_test, ensemble_pred, zero_division=0)
ens_rec = recall_score(y_test, ensemble_pred, zero_division=0)
ens_f1 = f1_score(y_test, ensemble_pred, zero_division=0)
ens_roc = roc_auc_score(y_test, ensemble_proba)
ens_pr_auc = average_precision_score(y_test, ensemble_proba)
ens_cm = confusion_matrix(y_test, ensemble_pred)

all_stats["Ensemble"] = {
    "accuracy": round(ens_acc, 6),
    "precision": round(ens_prec, 6),
    "recall": round(ens_rec, 6),
    "f1_score": round(ens_f1, 6),
    "roc_auc": round(ens_roc, 6),
    "pr_auc": round(ens_pr_auc, 6),
    "confusion_matrix": ens_cm.tolist(),
}

print(f"  Accuracy : {ens_acc:.6f}")
print(f"  Precision: {ens_prec:.6f}")
print(f"  Recall   : {ens_rec:.6f}")
print(f"  F1 Score : {ens_f1:.6f}")
print(f"  ROC-AUC  : {ens_roc:.6f}")
print(f"  PR-AUC   : {ens_pr_auc:.6f}")
print(f"  Confusion Matrix:\n  {ens_cm}\n")
print(classification_report(y_test, ensemble_pred, target_names=["Legit", "Fraud"]))

# Save all metrics
stats_path = os.path.join(MODEL_DIR, "model_stats.json")
with open(stats_path, "w") as f:
    json.dump(all_stats, f, indent=2)
print(f"\n  -> Metrics saved to model/model_stats.json")


# ── 7. Final Comparison Table ────────────────────────────────────────────────
print("\n[7/7] Final Comparison\n")

# Build the table
header = (
    "+-------------------------+----------+-----------+--------+----------+---------+"
)
sep = (
    "+-------------------------+----------+-----------+--------+----------+---------+"
)
footer = (
    "+-------------------------+----------+-----------+--------+----------+---------+"
)
col_header = (
    "| Model                   | Accuracy | Precision | Recall | F1 Score | ROC-AUC |"
)

print(header)
print(col_header)
print(sep)

for name, stats in all_stats.items():
    prefix = "* " if name == "Ensemble" else "  "
    display_name = f"Ensemble (Avg)" if name == "Ensemble" else name
    label = f"{prefix}{display_name}"
    print(
        f"| {label:<23} "
        f"|  {stats['accuracy']:.4f} "
        f"|   {stats['precision']:.4f}  "
        f"| {stats['recall']:.4f} "
        f"|  {stats['f1_score']:.4f}  "
        f"| {stats['roc_auc']:.3f}  |"
    )

print(footer)

print("\n[DONE] Training complete! All models and metrics saved to backend/model/\n")
