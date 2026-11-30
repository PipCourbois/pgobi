"""Tests for the UMAP warm-up that runs at server startup."""

from app.services.warmup import start_warm_up_in_background, warm_up_umap


def test_warm_up_runs_umap_and_reports_elapsed_seconds() -> None:
    """The warm-up completes and returns how long it took."""
    elapsed = warm_up_umap()

    assert isinstance(elapsed, float)
    assert elapsed >= 0


def test_background_warm_up_finishes() -> None:
    """Starting the warm-up in the background returns a thread that completes."""
    thread = start_warm_up_in_background()

    thread.join(timeout=300)

    assert not thread.is_alive()
