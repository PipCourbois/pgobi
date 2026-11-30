"""Tests for the UMAP projection endpoint."""

import uuid
from io import BytesIO

from fastapi.testclient import TestClient

from main import app

client = TestClient(app)

ROW_COUNT = 60


def _upload(csv_content: bytes, filename: str = "umap.csv") -> str:
    """Upload CSV bytes and return the new dataset ID."""
    files = {"file": (filename, BytesIO(csv_content), "text/csv")}
    response = client.post("/api/datasets", files=files)
    assert response.status_code == 201
    return response.json()["dataset"]["id"]


def _clustered_csv() -> bytes:
    """Two well-separated groups of rows across three columns."""
    lines = ["a,b,c"]
    for i in range(ROW_COUNT):
        base = 0.0 if i < ROW_COUNT // 2 else 50.0
        lines.append(f"{base + (i % 5) * 0.1},{base + (i % 7) * 0.1},{base + (i % 3) * 0.1}")
    return ("\n".join(lines) + "\n").encode()


def test_umap_returns_one_embedding_point_per_row() -> None:
    """UMAP returns a 2-D point for every row, in dataset row order."""
    dataset_id = _upload(_clustered_csv())

    response = client.get(
        f"/api/datasets/{dataset_id}/umap",
        params={"n_neighbors": 10, "min_dist": 0.1, "n_components": 2},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == dataset_id
    assert data["columns"] == ["a", "b", "c"]
    assert len(data["embedding"]) == ROW_COUNT
    assert all(len(point) == 2 for point in data["embedding"])
    assert data["n_neighbors"] == 10
    assert data["min_dist"] == 0.1


def test_umap_separates_two_clusters() -> None:
    """Rows from the two groups end up further apart than rows within a group."""
    dataset_id = _upload(_clustered_csv())

    data = client.get(
        f"/api/datasets/{dataset_id}/umap",
        params={"n_neighbors": 10, "min_dist": 0.1, "n_components": 2},
    ).json()

    first = data["embedding"][: ROW_COUNT // 2]
    second = data["embedding"][ROW_COUNT // 2 :]

    def centre(points: list[list[float]]) -> tuple[float, float]:
        return (
            sum(p[0] for p in points) / len(points),
            sum(p[1] for p in points) / len(points),
        )

    def spread(points: list[list[float]], middle: tuple[float, float]) -> float:
        return sum(((p[0] - middle[0]) ** 2 + (p[1] - middle[1]) ** 2) ** 0.5 for p in points) / len(points)

    centre_a = centre(first)
    centre_b = centre(second)
    gap = ((centre_a[0] - centre_b[0]) ** 2 + (centre_a[1] - centre_b[1]) ** 2) ** 0.5
    within = (spread(first, centre_a) + spread(second, centre_b)) / 2

    assert gap > within


def test_umap_is_repeatable_for_the_same_settings() -> None:
    """The same request gives the same layout."""
    dataset_id = _upload(_clustered_csv())
    params = {"n_neighbors": 10, "min_dist": 0.1, "n_components": 2}

    first = client.get(f"/api/datasets/{dataset_id}/umap", params=params).json()
    second = client.get(f"/api/datasets/{dataset_id}/umap", params=params).json()

    assert first["embedding"] == second["embedding"]


def test_umap_rejects_too_many_neighbors() -> None:
    """n_neighbors must be below the row count."""
    dataset_id = _upload(_clustered_csv())

    response = client.get(
        f"/api/datasets/{dataset_id}/umap",
        params={"n_neighbors": ROW_COUNT, "min_dist": 0.1, "n_components": 2},
    )

    assert response.status_code == 400


def test_umap_rejects_unsupported_component_count() -> None:
    """Only 2 or 3 output dimensions are supported."""
    dataset_id = _upload(_clustered_csv())

    response = client.get(
        f"/api/datasets/{dataset_id}/umap",
        params={"n_neighbors": 10, "min_dist": 0.1, "n_components": 5},
    )

    assert response.status_code == 422


def test_umap_unknown_dataset_returns_404() -> None:
    """An ID that was never uploaded returns 404."""
    response = client.get(
        f"/api/datasets/{uuid.uuid4()}/umap",
        params={"n_neighbors": 10, "min_dist": 0.1, "n_components": 2},
    )

    assert response.status_code == 404
