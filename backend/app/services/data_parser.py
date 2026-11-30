"""CSV parsing and data transformation service."""

import uuid
from pathlib import Path
from typing import Any, BinaryIO

import pandas as pd

from app.core.models import Dataset, DatasetMetadata, DatasetPreview, FullDataset


def _to_records(df: pd.DataFrame) -> list[dict[str, Any]]:
    """
    Convert a DataFrame to JSON-safe dict records.

    Missing values (NaN) become None, because NaN is not valid JSON.

    Args:
        df: DataFrame to convert

    Returns:
        One dict per row, with None for missing values
    """
    return [
        {column: (None if pd.isna(value) else value) for column, value in row.items()}
        for row in df.to_dict(orient="records")
    ]


def parse_csv_file(file: BinaryIO, filename: str) -> Dataset:
    """
    Parse uploaded CSV file into structured Dataset.

    Args:
        file: Binary file object from upload
        filename: Original filename

    Returns:
        Dataset with metadata and preview

    Raises:
        ValueError: If CSV is invalid or empty
        pd.errors.ParserError: If CSV parsing fails
    """
    try:
        df = pd.read_csv(file)
    except pd.errors.ParserError as e:
        raise ValueError(f"Invalid CSV format: {e}") from e

    if df.empty:
        raise ValueError("CSV file is empty")

    if len(df.columns) == 0:
        raise ValueError("CSV has no columns")

    dataset_id = str(uuid.uuid4())
    row_count = len(df)
    column_count = len(df.columns)
    columns = df.columns.tolist()
    dtypes = {col: str(dtype) for col, dtype in df.dtypes.items()}

    head_rows = _to_records(df.head(10))
    tail_rows = _to_records(df.tail(10))

    metadata = DatasetMetadata(
        filename=filename,
        row_count=row_count,
        column_count=column_count,
        columns=columns,
        dtypes=dtypes,
    )

    preview = DatasetPreview(head=head_rows, tail=tail_rows)

    return Dataset(id=dataset_id, metadata=metadata, preview=preview)


def save_uploaded_file(
    file: BinaryIO, filename: str, data_dir: Path, dataset_id: str
) -> Path:
    """
    Save uploaded file to data directory, named by its dataset ID.

    Args:
        file: Binary file object
        filename: Original filename
        data_dir: Directory to save file
        dataset_id: ID the dataset was given at parse time

    Returns:
        Path to saved file
    """
    data_dir.mkdir(parents=True, exist_ok=True)
    file_path = data_dir / f"{dataset_id}_{filename}"

    with open(file_path, "wb") as f:
        f.write(file.read())

    file.seek(0)
    return file_path


def load_dataframe(dataset_id: str, data_dir: Path) -> tuple[str, pd.DataFrame]:
    """
    Load a previously uploaded dataset as a DataFrame.

    Args:
        dataset_id: ID returned by the upload endpoint
        data_dir: Directory where uploads are saved

    Returns:
        Normalized dataset ID and the full DataFrame

    Raises:
        FileNotFoundError: If the ID is malformed or no file matches it
    """
    try:
        normalized_id = str(uuid.UUID(dataset_id))
    except ValueError as e:
        raise FileNotFoundError(f"Dataset {dataset_id} not found") from e

    matches = sorted(data_dir.glob(f"{normalized_id}_*"))
    if not matches:
        raise FileNotFoundError(f"Dataset {dataset_id} not found")

    return normalized_id, pd.read_csv(matches[0])


def load_full_dataset(dataset_id: str, data_dir: Path) -> FullDataset:
    """
    Load every row of a previously uploaded dataset.

    Args:
        dataset_id: ID returned by the upload endpoint
        data_dir: Directory where uploads are saved

    Returns:
        FullDataset with all rows; missing values are None

    Raises:
        FileNotFoundError: If the ID is malformed or no file matches it
    """
    normalized_id, df = load_dataframe(dataset_id, data_dir)
    rows = _to_records(df)

    return FullDataset(id=normalized_id, columns=df.columns.tolist(), rows=rows)
