"""Projection services: PCA now; t-SNE and UMAP follow the same pattern."""

from pathlib import Path

import pandas as pd
import umap
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
from sklearn.preprocessing import StandardScaler

from app.core.models import PcaResponse, TsneResponse, UmapResponse
from app.services.data_parser import load_dataframe

RANDOM_STATE = 42


def _numeric_columns(df: pd.DataFrame) -> list[str]:
    return df.select_dtypes(include="number").columns.tolist()


def _validate_columns(df: pd.DataFrame, columns: list[str]) -> None:
    """Raise ValueError if any column is missing or not numeric."""
    unknown = [column for column in columns if column not in df.columns]
    if unknown:
        raise ValueError(f"Unknown column(s): {', '.join(unknown)}")

    non_numeric = [
        column for column in columns if not pd.api.types.is_numeric_dtype(df[column])
    ]
    if non_numeric:
        raise ValueError(f"Column(s) are not numeric: {', '.join(non_numeric)}")


def _validate_request(
    df: pd.DataFrame, columns: list[str], n_components: int
) -> None:
    """Raise ValueError if the columns or component count cannot be used."""
    _validate_columns(df, columns)

    largest_allowed = min(len(columns), len(df))
    if not 1 <= n_components <= largest_allowed:
        raise ValueError(
            f"n_components must be between 1 and {largest_allowed}"
        )


def _standardized_matrix(df: pd.DataFrame, columns: list[str]) -> "np.ndarray":
    """Numeric columns, missing cells filled with the column mean, scaled to mean 0 and sd 1."""
    values = df[columns].astype(float)
    values = values.fillna(values.mean()).fillna(0.0)
    return StandardScaler().fit_transform(values)


def _selected_columns(df: pd.DataFrame, columns: list[str] | None) -> list[str]:
    return columns if columns else _numeric_columns(df)


def compute_pca(
    dataset_id: str,
    data_dir: Path,
    columns: list[str] | None,
    n_components: int,
) -> PcaResponse:
    """
    Run PCA on standardized numeric columns of an uploaded dataset.

    Missing cells are filled with the column mean (or 0 if a column is empty),
    so every row keeps a score and row order matches the full dataset.

    Raises:
        FileNotFoundError: If the dataset ID is unknown
        ValueError: If the columns or component count are invalid
    """
    normalized_id, df = load_dataframe(dataset_id, data_dir)

    selected = _selected_columns(df, columns)
    _validate_request(df, selected, n_components)

    scaled = _standardized_matrix(df, selected)

    pca = PCA(n_components=n_components)
    scores = pca.fit_transform(scaled)

    return PcaResponse(
        id=normalized_id,
        columns=selected,
        explained_variance_ratio=pca.explained_variance_ratio_.tolist(),
        loadings=pca.components_.tolist(),
        scores=scores.tolist(),
    )


def compute_tsne(
    dataset_id: str,
    data_dir: Path,
    columns: list[str] | None,
    perplexity: float,
    n_components: int,
) -> TsneResponse:
    """
    Run t-SNE on standardized numeric columns of an uploaded dataset.

    Uses a fixed random seed, so the same request gives the same layout.

    Raises:
        FileNotFoundError: If the dataset ID is unknown
        ValueError: If the columns or perplexity are invalid
    """
    normalized_id, df = load_dataframe(dataset_id, data_dir)

    selected = _selected_columns(df, columns)
    _validate_columns(df, selected)

    if not 0 < perplexity < len(df):
        raise ValueError(f"perplexity must be above 0 and below the row count ({len(df)})")

    scaled = _standardized_matrix(df, selected)

    tsne = TSNE(
        n_components=n_components,
        perplexity=perplexity,
        random_state=RANDOM_STATE,
    )
    embedding = tsne.fit_transform(scaled)

    return TsneResponse(
        id=normalized_id,
        columns=selected,
        perplexity=perplexity,
        embedding=embedding.tolist(),
        kl_divergence=float(tsne.kl_divergence_),
    )


def compute_umap(
    dataset_id: str,
    data_dir: Path,
    columns: list[str] | None,
    n_neighbors: int,
    min_dist: float,
    n_components: int,
) -> UmapResponse:
    """
    Run UMAP on standardized numeric columns of an uploaded dataset.

    Uses a fixed random seed, so the same request gives the same layout.

    Raises:
        FileNotFoundError: If the dataset ID is unknown
        ValueError: If the columns or neighbour count are invalid
    """
    normalized_id, df = load_dataframe(dataset_id, data_dir)

    selected = _selected_columns(df, columns)
    _validate_columns(df, selected)

    if not 2 <= n_neighbors < len(df):
        raise ValueError(f"n_neighbors must be between 2 and {len(df) - 1} (the row count is {len(df)})")

    scaled = _standardized_matrix(df, selected)

    reducer = umap.UMAP(
        n_components=n_components,
        n_neighbors=n_neighbors,
        min_dist=min_dist,
        random_state=RANDOM_STATE,
    )
    embedding = reducer.fit_transform(scaled)

    return UmapResponse(
        id=normalized_id,
        columns=selected,
        n_neighbors=n_neighbors,
        min_dist=min_dist,
        embedding=embedding.tolist(),
    )
