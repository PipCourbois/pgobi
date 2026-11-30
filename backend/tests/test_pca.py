"""Tests for the PCA projection endpoint."""

import uuid
from io import BytesIO

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def _upload(csv_content: bytes, filename: str = "pca.csv") -> str:
    """Upload CSV bytes and return the new dataset ID."""
    files = {"file": (filename, BytesIO(csv_content), "text/csv")}
    response = client.post("/api/datasets", files=files)
    assert response.status_code == 201
    return response.json()["dataset"]["id"]


def _three_column_csv() -> bytes:
    """A dataset where one direction carries most of the variation."""
    lines = ["x,y,z"]
    for i in range(50):
        x = float(i)
        lines.append(f"{x},{2 * x + 0.1 * (i % 3)},{0.5 * i % 7}")
    return ("\n".join(lines) + "\n").encode()


def test_pca_returns_variance_loadings_and_scores() -> None:
    """PCA returns one score per row and one loading vector per component."""
    dataset_id = _upload(_three_column_csv())

    response = client.get(f"/api/datasets/{dataset_id}/pca", params={"n_components": 2})

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == dataset_id
    assert data["columns"] == ["x", "y", "z"]
    assert len(data["explained_variance_ratio"]) == 2
    assert len(data["loadings"]) == 2
    assert all(len(vector) == 3 for vector in data["loadings"])
    assert len(data["scores"]) == 50
    assert all(len(point) == 2 for point in data["scores"])


def test_pca_variance_ratios_are_ordered_and_bounded() -> None:
    """The first component explains the most variance, and ratios sum to at most 1."""
    dataset_id = _upload(_three_column_csv())

    data = client.get(f"/api/datasets/{dataset_id}/pca", params={"n_components": 3}).json()

    ratios = data["explained_variance_ratio"]
    assert ratios == sorted(ratios, reverse=True)
    assert 0.99 < sum(ratios) <= 1.0 + 1e-9


def test_pca_accepts_a_column_subset() -> None:
    """Only the requested columns are used."""
    dataset_id = _upload(_three_column_csv())

    response = client.get(
        f"/api/datasets/{dataset_id}/pca",
        params={"columns": "x,y", "n_components": 2},
    )

    assert response.status_code == 200
    assert response.json()["columns"] == ["x", "y"]
    assert all(len(vector) == 2 for vector in response.json()["loadings"])


def test_pca_rejects_more_components_than_columns() -> None:
    """Asking for more components than columns is a client error."""
    dataset_id = _upload(_three_column_csv())

    response = client.get(f"/api/datasets/{dataset_id}/pca", params={"n_components": 4})

    assert response.status_code == 400


def test_pca_rejects_unknown_column() -> None:
    """A column that does not exist is a client error."""
    dataset_id = _upload(_three_column_csv())

    response = client.get(
        f"/api/datasets/{dataset_id}/pca",
        params={"columns": "x,nope", "n_components": 1},
    )

    assert response.status_code == 400


def test_pca_unknown_dataset_returns_404() -> None:
    """An ID that was never uploaded returns 404."""
    response = client.get(f"/api/datasets/{uuid.uuid4()}/pca", params={"n_components": 2})

    assert response.status_code == 404


def test_pca_fills_missing_values_so_row_count_is_kept() -> None:
    """Missing cells are filled with the column mean, so every row keeps a score."""
    dataset_id = _upload(b"a,b\n1,2\n,4\n3,6\n5,\n", "gaps.csv")

    data = client.get(f"/api/datasets/{dataset_id}/pca", params={"n_components": 1}).json()

    assert len(data["scores"]) == 4
