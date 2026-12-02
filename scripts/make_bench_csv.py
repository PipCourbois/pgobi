"""Write synthetic CSV files for the performance baseline (docs/performance-baseline.md).

Usage: python scripts/make_bench_csv.py <output_dir>
Creates bench_10k.csv, bench_50k.csv and bench_100k.csv with 6 numeric columns
and one text column (3 categories), so colour and shape encodings can be exercised.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

# Sizes are drawn in this order from one seeded generator, so add new sizes at the end
SIZES = {"10k": 10_000, "50k": 50_000, "100k": 100_000, "1k": 1_000, "5k": 5_000}
SEED = 2026


def make_frame(rows: int, rng: np.random.Generator) -> pd.DataFrame:
    labels = rng.choice(["alpha", "beta", "gamma"], size=rows)
    data = {f"v{i}": rng.normal(loc=i, scale=1.0 + i * 0.1, size=rows) for i in range(6)}
    data["group"] = labels
    return pd.DataFrame(data)


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("usage: make_bench_csv.py <output_dir>")
    out_dir = Path(sys.argv[1])
    out_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(SEED)
    for name, rows in SIZES.items():
        path = out_dir / f"bench_{name}.csv"
        make_frame(rows, rng).to_csv(path, index=False)
        print(f"wrote {path} ({rows} rows)")


if __name__ == "__main__":
    main()
