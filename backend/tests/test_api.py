import csv
import io

from fastapi.testclient import TestClient

from backend.app.main import app


def test_complete_prediction_workflow():
    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200 and health.json()["model_ready"]
        metrics = client.get("/model-metrics").json()
        assert set(metrics["models"]) == {
            "logistic_regression",
            "random_forest",
            "xgboost",
        }
        assert metrics["dataset"]["id_excluded"] is True
        samples = client.get("/sample-transactions").json()
        assert len(samples) >= 2
        sample = samples[0]
        assert "segment" not in sample and "Amount" not in sample["features"]
        body = {
            "Amount": sample["amount"],
            "features": sample["features"],
            "model": "random_forest",
        }
        single = client.post("/predict", json=body)
        assert single.status_code == 200
        assert single.json()["status"] in {"Fraud", "Legitimate"}
        assert 0 <= single.json()["fraud_probability"] <= 1

        buf = io.StringIO()
        fields = ["id", "Class", *sample["features"], "Amount"]
        writer = csv.DictWriter(buf, fieldnames=fields)
        writer.writeheader()
        writer.writerows(
            [
                {
                    "id": 999,
                    "Class": 1,
                    **sample["features"],
                    "Amount": sample["amount"],
                },
                {
                    "id": 1000,
                    "Class": 0,
                    **sample["features"],
                    "Amount": sample["amount"],
                },
            ]
        )
        batch = client.post(
            "/predict-batch?model=xgboost",
            files={"file": ("transactions.csv", buf.getvalue(), "text/csv")},
        )
        assert batch.status_code == 200 and batch.json()["summary"]["total"] == 2
        assert batch.json()["items"][0]["model"] == "xgboost"
        assert (
            batch.json()["items"][0]["fraud_probability"]
            == batch.json()["items"][1]["fraud_probability"]
        )

        before = client.get("/dashboard").json()["total_analysed"]
        bad_rows = io.StringIO()
        writer = csv.DictWriter(bad_rows, fieldnames=fields)
        writer.writeheader()
        writer.writerow({"id": 1, "Class": 0, **sample["features"], "Amount": 1})
        writer.writerow({"id": 2, "Class": 0, **sample["features"], "Amount": "NaN"})
        invalid = client.post(
            "/predict-batch",
            files={"file": ("invalid.csv", bad_rows.getvalue(), "text/csv")},
        )
        assert invalid.status_code == 422
        assert client.get("/dashboard").json()["total_analysed"] == before

        assert client.get("/history?q=random").json()["total"] >= 1
        assert client.get("/dashboard").json()["total_analysed"] >= 3
        assert (
            client.post(
                "/predict", json={"Amount": sample["amount"], "features": {"V1": 1}}
            ).status_code
            == 422
        )
        missing = client.post(
            "/predict-batch",
            files={"file": ("bad.csv", "Amount,V1\n3,1", "text/csv")},
        )
        assert missing.status_code == 422
