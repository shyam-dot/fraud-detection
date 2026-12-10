from __future__ import annotations
import io, zipfile
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/raw/creditcard_2023.csv"
URL = "https://www.kaggle.com/api/v1/datasets/download/nelgiriyewithana/credit-card-fraud-detection-dataset-2023?datasetVersionNumber=1"
REQUIRED = {*[f"V{i}" for i in range(1, 29)], "Amount", "Class", "id"}


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    print("Downloading the public Kaggle 2023 dataset…")
    with requests.get(URL, stream=True, timeout=(30, 180)) as response:
        response.raise_for_status()
        archive = io.BytesIO()
        for chunk in response.iter_content(1024 * 1024):
            if chunk:
                archive.write(chunk)
    with zipfile.ZipFile(archive) as zf:
        files = [f for f in zf.namelist() if f.lower().endswith(".csv")]
        if not files:
            raise RuntimeError("The Kaggle archive did not contain a CSV file.")
        name = next((f for f in files if "2023" in Path(f).name), files[0])
        with zf.open(name) as src:
            header = src.readline().decode("utf-8-sig").strip().split(",")
            missing = REQUIRED - set(header)
            if missing:
                raise RuntimeError(
                    f"Unexpected dataset schema; missing columns: {sorted(missing)}"
                )
            with OUT.open("wb") as dst:
                dst.write((",".join(header) + "\n").encode("utf-8"))
                while chunk := src.read(1024 * 1024):
                    dst.write(chunk)
    print(f"Dataset saved to {OUT} (excluded from git).")


if __name__ == "__main__":
    main()
