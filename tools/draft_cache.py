"""Optional local Blender export cache. Never a source of approval."""
import hashlib
import os
from pathlib import Path
import tempfile


def save(folder, model, source):
    # One atomic record per filename, bounded to the latest export.
    folder.mkdir(parents=True, exist_ok=True)
    data = model.read_bytes()
    record = folder / (model.name + ".draft")
    with tempfile.NamedTemporaryFile(dir=folder, delete=False) as tmp:
        try:
            tmp.write(source.encode("ascii") + hashlib.sha256(data).digest() + data)
            tmp.close()
            os.replace(tmp.name, record)
        finally:
            Path(tmp.name).unlink(missing_ok=True)


def restore(folder, model, source):
    try:
        raw = (folder / (model.name + ".draft")).read_bytes()
    except FileNotFoundError:
        return False
    if raw[:64] != source.encode("ascii") or len(raw) <= 96:
        return False
    data = raw[96:]
    if hashlib.sha256(data).digest() != raw[64:96]:
        return False
    # Use a private copy; later cache replacement cannot alter this run.
    with model.open("xb") as out:
        out.write(data)
    return True
