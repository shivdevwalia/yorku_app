"""Budgeted, allow-listed fetcher for the Kuali catalogue (implementation.md ground rule 5).

Limits: host allow-list (also checked after redirects), at most 2 concurrent requests,
serialized start delay, per-run request budget, no retries, generic user agent.
A 403 stops the run and marks the source unavailable; the client is never disguised.
"""

from __future__ import annotations

import json
import threading
import time
import urllib.error
import urllib.request
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from . import PARSER_VERSION
from .normalize import normalize_detail

ALLOWED_HOSTS = {"york.kuali.co"}
USER_AGENT = "yorkindex-catalogue-fetcher/0.1 (student course-catalogue project)"
BASE = "https://york.kuali.co/api/v1/catalog"
MAX_BYTES = 16 * 1024 * 1024
TIMEOUT = 30


class SourceUnavailable(Exception):
    """HTTP 403 or another block. Stop; do not retry or evade."""


class BudgetExceeded(Exception):
    pass


class HostNotAllowed(Exception):
    pass


def check_host(url: str) -> None:
    if urlparse(url).hostname not in ALLOWED_HOSTS:
        raise HostNotAllowed(url)


class _CheckedRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):  # type: ignore[no-untyped-def]
        check_host(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class Fetcher:
    def __init__(self, budget: int, start_delay: float = 0.4, concurrency: int = 2) -> None:
        self.budget = budget
        self.start_delay = start_delay
        self.concurrency = min(concurrency, 2)
        self.requests = 0
        self.failures = 0
        self.blocked = False
        self._lock = threading.Lock()
        self._next_start = 0.0
        self._opener = urllib.request.build_opener(_CheckedRedirect)

    def _reserve(self) -> None:
        with self._lock:
            if self.blocked:
                raise SourceUnavailable("source marked unavailable earlier in this run")
            if self.requests >= self.budget:
                raise BudgetExceeded(f"request budget {self.budget} used")
            self.requests += 1
            now = time.monotonic()
            wait = max(0.0, self._next_start - now)
            self._next_start = max(now, self._next_start) + self.start_delay
        if wait:
            time.sleep(wait)

    def get_json(self, url: str) -> Any:
        check_host(url)
        self._reserve()
        req = urllib.request.Request(
            url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"}
        )
        try:
            with self._opener.open(req, timeout=TIMEOUT) as resp:
                check_host(resp.geturl())
                data = resp.read(MAX_BYTES + 1)
        except urllib.error.HTTPError as e:
            with self._lock:
                self.failures += 1
                if e.code == 403:
                    self.blocked = True
            if e.code == 403:
                raise SourceUnavailable(f"403 from {url}") from e
            raise
        except Exception:
            with self._lock:
                self.failures += 1
            raise
        if len(data) > MAX_BYTES:
            raise ValueError("response too large")
        return json.loads(data)


def _slim_index_row(r: dict[str, Any]) -> dict[str, Any]:
    subj = r.get("subjectCode") or {}
    return {
        "pid": r["pid"],
        "catalog_course_id": r.get("__catalogCourseId"),
        "title": r.get("title"),
        "language": (r.get("languageOfInstruction") or {}).get("name"),
        "subject_code": subj.get("name"),
        "subject_description": subj.get("description"),
    }


def fetch_catalogue(
    catalog_id: str,
    out_dir: Path,
    budget: int,
    limit: int | None = None,
    fetcher: Fetcher | None = None,
    log: Callable[[str], None] = print,
) -> dict[str, Any]:
    """Fetch metadata + index (2 requests), then per-course details until the budget is used.

    Resumable: details already in details.jsonl are skipped. Only normalized fields are written;
    raw responses are never stored.
    """
    f = fetcher or Fetcher(budget)
    out_dir.mkdir(parents=True, exist_ok=True)
    now = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

    meta_url = f"{BASE}/public/catalogs/{catalog_id}"
    meta = f.get_json(meta_url)
    index_url = f"{BASE}/courses/{catalog_id}"
    index = f.get_json(index_url)
    (out_dir / "meta.json").write_text(
        json.dumps(
            {
                "catalog_id": catalog_id,
                "title": meta.get("title"),
                "valid_from": meta.get("startDate") or meta.get("dateStart"),
                "valid_to": meta.get("endDate") or meta.get("dateEnd"),
                "index_url": index_url,
                "retrieved_at": now,
                "parser_version": PARSER_VERSION,
                "index_count": len(index),
            },
            indent=1,
        ),
        encoding="utf-8",
    )
    slim = [_slim_index_row(r) for r in index]
    (out_dir / "index.json").write_text(json.dumps(slim), encoding="utf-8")

    details_path = out_dir / "details.jsonl"
    done: set[str] = set()
    if details_path.exists():
        for line in details_path.read_text(encoding="utf-8").split(chr(10)):
            if line.strip():
                done.add(json.loads(line)["pid"])
    todo = [r["pid"] for r in slim if r["pid"] not in done]
    if limit is not None:
        todo = todo[:limit]
    log(f"index {len(slim)} courses; {len(done)} details already stored; {len(todo)} to fetch")

    write_lock = threading.Lock()
    quarantined: list[str] = []
    stored = 0

    def one(pid: str) -> None:
        nonlocal stored
        url = f"{BASE}/course/{catalog_id}/{pid}"
        norm = normalize_detail(f.get_json(url))
        with write_lock:
            if norm is None:
                quarantined.append(pid)
                return
            norm["source_url"] = url
            norm["retrieved_at"] = now
            with details_path.open("a", encoding="utf-8") as fh:
                fh.write(json.dumps(norm, ensure_ascii=False) + "\n")
            stored += 1

    stopped: str | None = None
    with ThreadPoolExecutor(max_workers=f.concurrency) as pool:
        futures = [pool.submit(one, pid) for pid in todo]
        for fut in futures:
            try:
                fut.result()
            except (SourceUnavailable, BudgetExceeded) as e:
                stopped = stopped or str(e)
                for other in futures:
                    other.cancel()
            except Exception as e:  # noqa: BLE001 - one bad record must not kill a resumable run
                log(f"failed: {type(e).__name__}: {e}")
    summary: dict[str, Any] = {
        "requests": f.requests,
        "failures": f.failures,
        "stored_this_run": stored,
        "quarantined": quarantined,
        "stopped": stopped,
    }
    log(json.dumps({k: (len(v) if k == "quarantined" else v) for k, v in summary.items()}))
    return summary
