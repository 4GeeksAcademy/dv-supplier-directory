from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from tinydb import TinyDB


_base_dir = Path(__file__).resolve().parent
_db_path = _base_dir / "data" / "db.json"
_db_path.parent.mkdir(parents=True, exist_ok=True)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_suppliers_table() -> tuple[TinyDB, Any]:
    db = TinyDB(_db_path)
    return db, db.table("suppliers")
