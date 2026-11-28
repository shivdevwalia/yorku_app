"""Command line entry: `python -m yorkindex_etl fetch|publish`."""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

from .build import ValidationError, build_and_publish
from .fetch import SourceUnavailable, fetch_catalogue

# Pinned 2026-2027 undergraduate catalogue (state.md "Catalogue pinning"). Switching years is an explicit step.
PINNED_CATALOG_ID = "691dc968c6306e23358308fc"
DEFAULT_DATA = Path(__file__).resolve().parents[2] / "data" / "catalogue"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="yorkindex-etl")
    sub = ap.add_subparsers(dest="cmd", required=True)

    f = sub.add_parser("fetch", help="fetch catalogue index and course details (budgeted, resumable)")
    f.add_argument("--catalog-id", default=PINNED_CATALOG_ID)
    f.add_argument("--budget", type=int, required=True, help="maximum HTTP requests this run")
    f.add_argument("--limit", type=int, help="maximum course details to fetch this run")
    f.add_argument("--data-dir", type=Path, default=DEFAULT_DATA)

    p = sub.add_parser("publish", help="build, validate and atomically publish into Postgres")
    p.add_argument("--data-dir", type=Path, default=DEFAULT_DATA)
    p.add_argument("--database-url", default=os.environ.get("DATABASE_URL"))

    args = ap.parse_args(argv)
    if args.cmd == "fetch":
        try:
            s = fetch_catalogue(args.catalog_id, args.data_dir / args.catalog_id, args.budget, args.limit)
        except SourceUnavailable as e:
            print(f"source unavailable, stopping: {e}", file=sys.stderr)
            return 2
        return 0 if not s["stopped"] else 3
    if not args.database_url:
        print("DATABASE_URL is not set", file=sys.stderr)
        return 2
    try:
        result = build_and_publish(args.database_url, args.data_dir / PINNED_CATALOG_ID)
    except ValidationError as e:
        print("REJECTED:", *e.problems, sep="\n  ", file=sys.stderr)
        return 1
    print(json.dumps(result))
    return 0
