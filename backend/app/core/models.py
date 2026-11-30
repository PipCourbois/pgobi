"""Pydantic data models for API validation and serialization."""

from typing import Any
from pydantic import BaseModel, Field


class DatasetMetadata(BaseModel):
    """Metadata about an uploaded dataset."""

    filename: str = Field(..., description="Original filename")
    row_count: int = Field(..., description="Number of rows", ge=0)
    column_count: int = Field(..., description="Number of columns", ge=0)
    columns: list[str] = Field(..., description="Column names")
    dtypes: dict[str, str] = Field(
        default_factory=dict, description="Data types per column"
    )


class DatasetPreview(BaseModel):
    """Preview of dataset rows."""

    head: list[dict[str, Any]] = Field(
        default_factory=list, description="First 10 rows as dict records"
    )
    tail: list[dict[str, Any]] = Field(
        default_factory=list, description="Last 10 rows as dict records"
    )


class Dataset(BaseModel):
    """Complete dataset response."""

    id: str = Field(..., description="Unique dataset identifier")
    metadata: DatasetMetadata
    preview: DatasetPreview


class FullDataset(BaseModel):
    """Every row of an uploaded dataset."""

    id: str = Field(..., description="Unique dataset identifier")
    columns: list[str] = Field(..., description="Column names")
    rows: list[dict[str, Any]] = Field(
        default_factory=list, description="All rows as dict records"
    )


class PcaResponse(BaseModel):
    """Principal component analysis of selected numeric columns."""

    id: str = Field(..., description="Unique dataset identifier")
    columns: list[str] = Field(..., description="Columns used, in order")
    explained_variance_ratio: list[float] = Field(
        ..., description="Share of variance per component, largest first"
    )
    loadings: list[list[float]] = Field(
        ..., description="One vector per component, one value per column"
    )
    scores: list[list[float]] = Field(
        ..., description="Projected coordinates per row, in dataset row order"
    )


class TsneResponse(BaseModel):
    """t-SNE embedding of selected numeric columns."""

    id: str = Field(..., description="Unique dataset identifier")
    columns: list[str] = Field(..., description="Columns used, in order")
    perplexity: float = Field(..., description="Neighbourhood size used")
    embedding: list[list[float]] = Field(
        ..., description="Low-dimensional coordinates per row, in dataset row order"
    )
    kl_divergence: float = Field(..., description="Final t-SNE cost; lower is better")


class UmapResponse(BaseModel):
    """UMAP embedding of selected numeric columns."""

    id: str = Field(..., description="Unique dataset identifier")
    columns: list[str] = Field(..., description="Columns used, in order")
    n_neighbors: int = Field(..., description="Neighbourhood size used")
    min_dist: float = Field(..., description="Minimum spacing between points")
    embedding: list[list[float]] = Field(
        ..., description="Low-dimensional coordinates per row, in dataset row order"
    )


class UploadResponse(BaseModel):
    """Response after successful file upload."""

    dataset: Dataset
    message: str = Field(default="Dataset uploaded successfully")
