from __future__ import annotations
import json, os, warnings
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.getenv("FRAUD_DATA_PATH", ROOT / "data/raw/creditcard_2023.csv"))
OUT = ROOT / "backend/artifacts"
FEATURES = [f"V{i}" for i in range(1, 29)] + ["Amount"]
OUT.mkdir(parents=True, exist_ok=True)
warnings.filterwarnings("ignore", category=UserWarning)


def main():
    if not DATA.exists():
        raise SystemExit(
            f"Dataset not found: {DATA}\nDownload the Kaggle 2023 dataset and save its CSV under data/raw/creditcard_2023.csv (or set FRAUD_DATA_PATH). See README.md."
        )
    print(f"Loading {DATA}...", flush=True)
    df = pd.read_csv(DATA)
    missing_cols = sorted(set(FEATURES + ["Class"]) - set(df.columns))
    if missing_cols:
        raise ValueError(f"Dataset is missing required columns: {missing_cols}")
    # The dataset's id is deliberately excluded; PCA components remain uninterpreted.
    X = df[FEATURES].apply(pd.to_numeric, errors="coerce")
    y = pd.to_numeric(df["Class"], errors="coerce")
    missing_rows = int((X.isna().any(axis=1) | y.isna()).sum())
    valid = (
        X.notna().all(axis=1) & y.notna() & np.isfinite(X).all(axis=1) & y.isin([0, 1])
    )
    X, y = X.loc[valid].astype("float32"), y.loc[valid].astype("int8")
    duplicate_mask = pd.concat([X, y.rename("Class")], axis=1).duplicated()
    duplicates = int(duplicate_mask.sum())
    # Dataset has no expected duplicate records; remove exact duplicates before splitting.
    dedup_index = ~duplicate_mask
    X, y = X.loc[dedup_index], y.loc[dedup_index]
    eda = {
        "source": "Kaggle Credit Card Fraud Detection Dataset 2023",
        "source_url": "https://www.kaggle.com/datasets/nelgiriyewithana/credit-card-fraud-detection-dataset-2023?utm_source=chatgpt.com",
        "rows_loaded": int(len(df)),
        "rows_used": int(len(X)),
        "feature_count": len(FEATURES),
        "features": FEATURES,
        "id_excluded": True,
        "class_distribution": {
            str(int(k)): int(v) for k, v in y.value_counts().sort_index().items()
        },
        "fraud_rate": float(y.mean()),
        "missing_rows_dropped": missing_rows,
        "duplicate_rows_dropped": duplicates,
        "amount": {
            "median": float(X.Amount.median()),
            "mean": float(X.Amount.mean()),
            "p95": float(X.Amount.quantile(0.95)),
        },
        "split": {
            "train_fraction": 0.8,
            "test_fraction": 0.2,
            "stratified": True,
            "random_state": 42,
        },
        "preprocessing": "StandardScaler fitted within each training pipeline only",
    }
    print(
        f'EDA: {eda["rows_loaded"]:,} rows; {duplicates:,} duplicates; {missing_rows} rows with missing values; fraud rate {y.mean():.1%}',
        flush=True,
    )
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    configs = {
        "logistic_regression": LogisticRegression(
            max_iter=1000, C=1.0, solver="lbfgs", n_jobs=-1
        ),
        "random_forest": RandomForestClassifier(
            n_estimators=100,
            max_depth=24,
            min_samples_leaf=2,
            max_features="sqrt",
            n_jobs=-1,
            random_state=42,
        ),
        "xgboost": XGBClassifier(
            n_estimators=250,
            max_depth=7,
            learning_rate=0.08,
            subsample=0.85,
            colsample_bytree=0.85,
            min_child_weight=2,
            reg_lambda=1.0,
            tree_method="hist",
            eval_metric="logloss",
            n_jobs=-1,
            random_state=42,
        ),
    }
    metrics = {}
    for name, estimator in configs.items():
        print(f"Training {name}...", flush=True)
        pipe = Pipeline([("scaler", StandardScaler()), ("classifier", estimator)])
        pipe.fit(X_train, y_train)
        pred = pipe.predict(X_test)
        proba = pipe.predict_proba(X_test)[:, 1]
        cm = confusion_matrix(y_test, pred, labels=[0, 1])
        metrics[name] = {
            "name": {
                "logistic_regression": "Logistic Regression",
                "random_forest": "Random Forest",
                "xgboost": "XGBoost",
            }[name],
            "accuracy": float(accuracy_score(y_test, pred)),
            "precision": float(precision_score(y_test, pred, zero_division=0)),
            "recall": float(recall_score(y_test, pred, zero_division=0)),
            "f1": float(f1_score(y_test, pred, zero_division=0)),
            "roc_auc": float(roc_auc_score(y_test, proba)),
            "pr_auc": float(average_precision_score(y_test, proba)),
            "confusion_matrix": cm.tolist(),
            "test_rows": int(len(y_test)),
        }
        joblib.dump(pipe, OUT / f"{name}.joblib", compress=3)
        print(
            f"  accuracy={metrics[name]['accuracy']:.4f} precision={metrics[name]['precision']:.4f} recall={metrics[name]['recall']:.4f} f1={metrics[name]['f1']:.4f} ROC-AUC={metrics[name]['roc_auc']:.4f} PR-AUC={metrics[name]['pr_auc']:.4f}",
            flush=True,
        )
    X_test_arr = X_test.reset_index(drop=True)
    y_test_arr = y_test.reset_index(drop=True)
    # Save representative hold-out samples for the in-product sample selector.
    fraud_ix = np.flatnonzero(y_test_arr.to_numpy() == 1)
    legit_ix = np.flatnonzero(y_test_arr.to_numpy() == 0)
    chosen = np.column_stack((legit_ix[:8], fraud_ix[:8])).ravel()
    samples = [
        {
            "sample_id": f"SMP-{i+1:03d}",
            "amount": float(X_test_arr.iloc[j]["Amount"]),
            "features": {k: float(X_test_arr.iloc[j][k]) for k in FEATURES[:-1]},
        }
        for i, j in enumerate(chosen)
    ]
    (OUT / "sample_transactions.json").write_text(json.dumps(samples), encoding="utf-8")
    (OUT / "model_metrics.json").write_text(
        json.dumps({"dataset": eda, "models": metrics}, indent=2), encoding="utf-8"
    )
    (OUT / "eda_report.json").write_text(json.dumps(eda, indent=2), encoding="utf-8")
    print(f"Models and metrics saved to {OUT}", flush=True)


if __name__ == "__main__":
    main()
