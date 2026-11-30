"""Projection endpoints (PCA now; t-SNE and UMAP later)."""

from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

from app.core.models import PcaResponse
from app.services.projections import compute_pca

router = APIRouter(prefix="/api/datasets", tags=["projections"])

DATA_DIR = Path(__file__).parent.parent.parent.parent / "data"


@router.get("/{dataset_id}/pca", response_model=PcaResponse)
async def get_pca(
    dataset_id: str,
    n_components: int = Query(2, ge=1, le=50),
    columns: str | None = Query(None, description="Comma-separated column names"),
) -> PcaResponse:
    """
    Principal component analysis of an uploaded dataset.

    Args:
        dataset_id: ID returned by the upload endpoint
        n_components: Number of components to compute
        columns: Columns to use; defaults to all numeric columns

    Raises:
        HTTPException: 404 if the dataset is unknown, 400 if the request is invalid
    """
    selected = [name.strip() for name in columns.split(",") if name.strip()] if columns else None

    try:
        return compute_pca(dataset_id, DATA_DIR, selected, n_components)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail="Dataset not found") from e
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
