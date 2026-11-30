"""Projection services: PCA now; t-SNE and UMAP follow the same pattern."""

from pathlib import Path

import pandas as pd
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

from app.core.models import PcaResponse
from app.services.data_parser import load_dataframe


def _numeric_columns(df: pd.DataFrame) -> list[str]:
    return df.select_dtypes(include="number").columns.tolist()


def _validate_request(
    df: pd.DataFrame, columns: list[str], n_components: int
) -> None:
    """Raise ValueError if the columns or component count cannot be used."""
    unknown = [column for column in columns if column not in df.columns]
    if unknown:
        raise ValueError(f"Unknown column(s): {', '.join(unknown)}")

    non_numeric = [
        column for column in columns if not pd.api.types.is_numeric_dtype(df[column])
    ]
    if non_numeric:
        raise ValueError(f"Column(s) are not numeric: {', '.join(non_numeric)}")

    largest_allowed = min(len(columns), len(df))
    if not 1 <= n_components <= largest_allowed:
        raise ValueError(
            f"n_components must be between 1 and {largest_allowed}"
        )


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

    selected = columns if columns else _numeric_columns(df)
    _validate_request(df, selected, n_components)

    values = df[selected].astype(float)
    values = values.fillna(values.mean()).fillna(0.0)
    scaled = StandardScaler().fit_transform(values)

    pca = PCA(n_components=n_components)
    scores = pca.fit_transform(scaled)

    return PcaResponse(
        id=normalized_id,
        columns=selected,
        explained_variance_ratio=pca.explained_variance_ratio_.tolist(),
        loadings=pca.components_.tolist(),
        scores=scores.tolist(),
    )
