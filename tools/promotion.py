"""Publish a verified batch together with both manifests on the same filesystem."""
import json
import os
from pathlib import Path


def promote(root, stage, changed, report, records, baseline):
    manifest = Path("docs/assets.json")
    cache = Path("docs/build-inputs.json")
    targets = [Path("public") / f for f in changed] + [manifest, cache]
    if len(set(targets)) != len(targets):
        raise ValueError("Duplicate batch target")
    (stage / manifest.name).write_bytes(report)
    (stage / cache.name).write_text(json.dumps(records, indent=2, sort_keys=True) + "\n")
    # Exclusive mkdir also excludes a concurrent publisher. Keep the undo
    # directory outside the disposable staging tree if recovery itself fails.
    lock = root / ".factory-recovery"
    lock.mkdir()
    applied = []
    try:
        for name, before in baseline.items():
            path = root / name
            if (path.read_bytes() if path.exists() else None) != before:
                raise RuntimeError(f"Another batch changed {name}, discarding")
        for rel in targets:
            dest = root / rel
            if dest.is_symlink():
                raise RuntimeError(f"Refusing symlink target {rel}")
            if dest.exists():
                os.link(dest, lock / rel.name)
        (lock / "targets.json").write_text(json.dumps([str(p) for p in targets]))
        for rel in targets:
            os.replace(stage / rel.name, root / rel)
            applied.append(rel)
        lock.rename(stage / "previous")
    except BaseException:
        for rel in reversed(applied):
            backup = lock / rel.name
            if backup.exists():
                os.replace(backup, root / rel)
            else:
                (root / rel).unlink()
        lock.rename(stage / "reverted")
        raise
