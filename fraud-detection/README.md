# FraudShield — Credit Card Fraud Detection

A complete ML-powered fraud detection system using a **3-model ensemble** (Random Forest + Logistic Regression + XGBoost) with a Flask REST API backend and a modern dark-themed web dashboard.

## Project Structure

```
fraud-detection/
├── backend/
│   ├── app.py                # Flask REST API
│   ├── train_model.py        # ML training pipeline
│   ├── model/                # Saved models & metrics (generated)
│   │   ├── random_forest.pkl
│   │   ├── logistic_regression.pkl
│   │   ├── xgboost.pkl
│   │   ├── scaler.pkl
│   │   └── model_stats.json
│   └── requirements.txt
├── frontend/
│   ├── index.html            # Dashboard UI
│   ├── style.css             # Dark theme styles
│   └── script.js             # API interactions & animations
├── data/
│   └── creditcard.csv        # Kaggle dataset (you provide)
└── README.md
```

## Setup & Run

### 1. Get the Dataset

Download `creditcard.csv` from [Kaggle](https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud) and place it in the `data/` folder (or project root).

### 2. Install Dependencies

```bash
pip install -r backend/requirements.txt
```

### 3. Train Models

```bash
python backend/train_model.py
```

This will:
- Load and preprocess the dataset
- Apply SMOTE for class balancing
- Train Random Forest, Logistic Regression, and XGBoost
- Evaluate each model + the ensemble
- Save all models, scaler, and metrics to `backend/model/`
- Print a comparison table

### 4. Start the API

```bash
python backend/app.py
```

The Flask server starts at **http://localhost:5000**.

### 5. Open the Dashboard

Open `frontend/index.html` in your browser. The dashboard will connect to the API at `localhost:5000`.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/model-stats` | Training metrics for all models |
| POST | `/api/predict` | Single transaction prediction (JSON) |
| POST | `/api/predict-csv` | Bulk CSV file prediction |

### Example: Single Prediction

```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{"Amount": 149.62, "Time": 0, "V1": -1.36, "V2": -0.07, "V3": 2.54, "V4": 1.38}'
```

Response:
```json
{
  "ensemble_probability": 0.03,
  "prediction": "LEGITIMATE",
  "model_probabilities": {
    "random_forest": 0.02,
    "logistic_regression": 0.05,
    "xgboost": 0.01
  }
}
```

## Models

| Model | Approach |
|-------|----------|
| Random Forest | 100 trees, max depth 20 |
| Logistic Regression | L2 regularization, LBFGS solver |
| XGBoost | 100 estimators, learning rate 0.1 |
| **Ensemble** | **Average probability of all 3 models** |

## Tech Stack

- **ML**: scikit-learn, XGBoost, imbalanced-learn (SMOTE)
- **Backend**: Flask, Flask-CORS
- **Frontend**: Vanilla HTML/CSS/JS with Inter + JetBrains Mono fonts
