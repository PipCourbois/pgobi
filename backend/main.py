"""FastAPI application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import datasets, projections
from app.services.warmup import start_warm_up_in_background

app = FastAPI(
    title="pgobi API",
    description="Multi-dimensional data visualization API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(datasets.router)
app.include_router(projections.router)


@app.on_event("startup")
async def start_umap_warm_up() -> None:
    """Compile UMAP in the background, so the first UMAP request is not slow."""
    start_warm_up_in_background()


@app.get("/")
async def root() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok", "message": "pgobi API is running"}


@app.get("/health")
async def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "healthy"}
