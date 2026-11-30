"""Tests for the full dataset endpoint."""

import uuid
from io import BytesIO

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

LARGE_ROW_COUNT = 10_050


def _upload(csv_content: bytes, filename: str = "full.csv") -> str:
    """Upload CSV bytes and return the new dataset ID."""
    files = {"file": (filename, BytesIO(csv_content), "text/csv")}
    response = client.post("/api/datasets", files=files)
    assert response.status_code == 201
    return response.json()["dataset"]["id"]


def _large_csv() -> bytes:
    """Build a CSV with LARGE_ROW_COUNT numeric rows."""
    lines = ["id,value"]
    lines.extend(f"{i},{i * 0.5}" for i in range(LARGE_ROW_COUNT))
    return ("\n".join(lines) + "\n").encode()


def test_full_dataset_returns_every_row() -> None:
    """The full endpoint returns all rows, not just the 20-row preview."""
    dataset_id = _upload(_large_csv(), "large.csv")

    response = client.get(f"/api/datasets/{dataset_id}/full")

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == dataset_id
    assert data["columns"] == ["id", "value"]
    assert len(data["rows"]) == LARGE_ROW_COUNT
    assert data["rows"][0] == {"id": 0, "value": 0.0}
    assert data["rows"][-1] == {
        "id": LARGE_ROW_COUNT - 1,
        "value": (LARGE_ROW_COUNT - 1) * 0.5,
    }


def test_full_dataset_unknown_id_returns_404() -> None:
    """An ID that was never uploaded returns 404."""
    response = client.get(f"/api/datasets/{uuid.uuid4()}/full")
    assert response.status_code == 404


def test_full_dataset_malformed_id_returns_404() -> None:
    """A malformed ID returns 404 without touching the file system."""
    response = client.get("/api/datasets/not-a-uuid/full")
    assert response.status_code == 404


def test_full_dataset_missing_values_become_null() -> None:
    """Empty CSV cells are returned as null, since NaN is not valid JSON."""
    dataset_id = _upload(b"a,b\n1,\n,2\n", "missing.csv")

    response = client.get(f"/api/datasets/{dataset_id}/full")

    assert response.status_code == 200
    assert response.json()["rows"] == [
        {"a": 1.0, "b": None},
        {"a": None, "b": 2.0},
    ]
