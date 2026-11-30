"""Warm-up for UMAP.

UMAP's core code is compiled by numba the first time it runs, which can take
around 30 seconds. Running a tiny UMAP at server startup moves that cost out
of the first user request.
"""

import threading
import time

import numpy as np
import umap

from app.services.projections import RANDOM_STATE

# UMAP uses exact neighbour search below ~4,096 rows and an approximate search above it.
# The warm-up must be large enough to compile the approximate path too.
WARM_UP_ROWS = 5000
WARM_UP_COLUMNS = 3
WARM_UP_NEIGHBORS = 5


def warm_up_umap() -> float:
    """Run a small UMAP so numba compiles before the first real request.

    Returns:
        Seconds the warm-up took
    """
    started = time.perf_counter()
    rng = np.random.default_rng(RANDOM_STATE)
    sample = rng.normal(size=(WARM_UP_ROWS, WARM_UP_COLUMNS))
    umap.UMAP(
        n_components=2,
        n_neighbors=WARM_UP_NEIGHBORS,
        min_dist=0.1,
        random_state=RANDOM_STATE,
    ).fit_transform(sample)
    return time.perf_counter() - started


def start_warm_up_in_background() -> threading.Thread:
    """Start the warm-up on a background thread so the server can start at once."""
    thread = threading.Thread(target=warm_up_umap, name="umap-warm-up", daemon=True)
    thread.start()
    return thread
