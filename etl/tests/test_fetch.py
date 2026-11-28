import json
import urllib.error

import pytest

from yorkindex_etl import fetch
from yorkindex_etl.fetch import (
    BudgetExceeded,
    Fetcher,
    HostNotAllowed,
    SourceUnavailable,
    check_host,
)


def test_allow_list_rejects_other_hosts():
    check_host("https://york.kuali.co/api/v1/catalog/x")
    for bad in ["https://evil.example.com/a", "http://localhost/a", "https://york.kuali.co.evil.com/a"]:
        with pytest.raises(HostNotAllowed):
            check_host(bad)


def test_get_json_rejects_disallowed_host_without_spending_budget():
    f = Fetcher(budget=5)
    with pytest.raises(HostNotAllowed):
        f.get_json("https://example.com/x")
    assert f.requests == 0


def test_concurrency_is_capped_at_two():
    assert Fetcher(budget=1, concurrency=50).concurrency == 2


def test_budget_is_enforced(monkeypatch):
    f = Fetcher(budget=2, start_delay=0)

    class R:
        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def geturl(self):
            return "https://york.kuali.co/x"

        def read(self, n):
            return json.dumps({"ok": 1}).encode()

    monkeypatch.setattr(f._opener, "open", lambda req, timeout: R())
    f.get_json("https://york.kuali.co/a")
    f.get_json("https://york.kuali.co/b")
    with pytest.raises(BudgetExceeded):
        f.get_json("https://york.kuali.co/c")
    assert f.requests == 2


def test_403_marks_source_unavailable_and_stops_further_requests(monkeypatch):
    f = Fetcher(budget=10, start_delay=0)

    def boom(req, timeout):
        raise urllib.error.HTTPError(req.full_url, 403, "Forbidden", {}, None)  # type: ignore[arg-type]

    monkeypatch.setattr(f._opener, "open", boom)
    with pytest.raises(SourceUnavailable):
        f.get_json("https://york.kuali.co/a")
    with pytest.raises(SourceUnavailable):
        f.get_json("https://york.kuali.co/b")
    assert f.requests == 1  # no retry, no second request


def test_user_agent_is_generic():
    assert "@" not in fetch.USER_AGENT and "yorkindex" in fetch.USER_AGENT
