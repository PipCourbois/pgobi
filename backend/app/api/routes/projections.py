"""Projection endpoints (PCA now; t-SNE and UMAP later)."""

from pathlib import Path

from fastapi import APIRouter, HTTPException, Query

from app.core.models import PcaResponse, TsneResponse, UmapResponse
from app.services.projections import compute_pca, compute_tsne, compute_umap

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


@router.get("/{dataset_id}/umap", response_model=UmapResponse)
async def get_umap(
    dataset_id: str,
    n_neighbors: int = Query(15, ge=2, le=200),
    min_dist: float = Query(0.1, ge=0.0, le=1.0),
    n_components: int = Query(2, ge=2, le=3),
    columns: str | None = Query(None, description="Comma-separated column names"),
) -> UmapResponse:
    """
    UMAP embedding of an uploaded dataset.

    Args:
        dataset_id: ID returned by the upload endpoint
        n_neighbors: Neighbourhood size; must be below the row count
        min_dist: Minimum spacing between points in the embedding, 0 to 1
        n_components: Output dimensions, 2 or 3
        columns: Columns to use; defaults to all numeric columns

    Raises:
        HTTPException: 404 if the dataset is unknown, 400 if the request is invalid
    """
    selected = [name.strip() for name in columns.split(",") if name.strip()] if columns else None

    try:
        return compute_umap(dataset_id, DATA_DIR, selected, n_neighbors, min_dist, n_components)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail="Dataset not found") from e
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.get("/{dataset_id}/tsne", response_model=TsneResponse)
async def get_tsne(
    dataset_id: str,
    perplexity: float = Query(30.0, gt=0, le=200),
    n_components: int = Query(2, ge=2, le=3),
    columns: str | None = Query(None, description="Comma-separated column names"),
) -> TsneResponse:
    """
    t-SNE embedding of an uploaded dataset.

    Args:
        dataset_id: ID returned by the upload endpoint
        perplexity: Neighbourhood size; must be below the row count
        n_components: Output dimensions, 2 or 3
        columns: Columns to use; defaults to all numeric columns

    Raises:
        HTTPException: 404 if the dataset is unknown, 400 if the request is invalid
    """
    selected = [name.strip() for name in columns.split(",") if name.strip()] if columns else None

    try:
        return compute_tsne(dataset_id, DATA_DIR, selected, perplexity, n_components)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail="Dataset not found") from e
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
