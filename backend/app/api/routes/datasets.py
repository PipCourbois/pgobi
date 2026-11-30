"""Dataset upload and management endpoints."""

from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.models import FullDataset, UploadResponse
from app.services.data_parser import (
    load_full_dataset,
    parse_csv_file,
    save_uploaded_file,
)

router = APIRouter(prefix="/api/datasets", tags=["datasets"])

DATA_DIR = Path(__file__).parent.parent.parent.parent / "data"


@router.post("", response_model=UploadResponse, status_code=201)
async def upload_dataset(file: UploadFile = File(...)) -> UploadResponse:
    """
    Upload and parse a CSV dataset.

    Args:
        file: Uploaded CSV file

    Returns:
        UploadResponse with dataset metadata and preview

    Raises:
        HTTPException: 400 if file is invalid or not CSV
        HTTPException: 500 if parsing fails
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")

    if not file.filename.endswith(".csv"):
        raise HTTPException(
            status_code=400, detail="Only CSV files are supported"
        )

    try:
        file_content = await file.read()
        await file.seek(0)

        from io import BytesIO

        file_stream = BytesIO(file_content)

        dataset = parse_csv_file(file_stream, file.filename)

        save_uploaded_file(
            BytesIO(file_content), file.filename, DATA_DIR, dataset.id
        )

        return UploadResponse(dataset=dataset)

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Failed to process file: {e}"
        ) from e


@router.get("/{dataset_id}/full", response_model=FullDataset)
async def get_full_dataset(dataset_id: str) -> FullDataset:
    """
    Return every row of an uploaded dataset.

    Args:
        dataset_id: ID returned by the upload endpoint

    Returns:
        FullDataset with columns and all rows

    Raises:
        HTTPException: 404 if the ID is malformed or unknown
    """
    try:
        return load_full_dataset(dataset_id, DATA_DIR)
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail="Dataset not found") from e
