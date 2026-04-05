#!/usr/bin/env python3
"""
aiButler runtime store.

Simple local JSON / JSONL persistence for the open-source Butler runtime.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any


class RuntimeStore:
    """Filesystem-backed persistence for Butler runtime state."""

    def __init__(self, base_dir: str | Path):
        self.base_dir = Path(base_dir).expanduser()
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def _path(self, relative: str) -> Path:
        return self.base_dir / relative

    def load_json(self, relative: str, default: Any) -> Any:
        path = self._path(relative)
        if not path.exists():
            return default
        return json.loads(path.read_text())

    def save_json(self, relative: str, data: Any) -> Path:
        path = self._path(relative)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, indent=2, default=str))
        return path

    def append_jsonl(self, relative: str, data: Any) -> Path:
        path = self._path(relative)
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("a", encoding="utf-8") as handle:
            handle.write(json.dumps(data, default=str) + "\n")
        return path

    def load_jsonl(self, relative: str, limit: int | None = None) -> list[dict[str, Any]]:
        path = self._path(relative)
        if not path.exists():
            return []

        rows: list[dict[str, Any]] = []
        for line in path.read_text().splitlines():
            if not line.strip():
                continue
            rows.append(json.loads(line))

        if limit is not None:
            return rows[-limit:]
        return rows
