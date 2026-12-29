"""Simulate a batch retry using an actual checked-in GLB, never the public path."""
from pathlib import Path
import sys
import tempfile
import hashlib

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "tools"))
from draft_cache import save, restore

source = hashlib.sha256(b"prior").hexdigest()
next_source = hashlib.sha256(b"adjusted ear").hexdigest()
with tempfile.TemporaryDirectory() as folder:
    model = root / "public/koi-far.glb"
    drafts = Path(folder) / "drafts"
    out = Path(folder) / model.name
    assert not restore(drafts,out,source)
    save(drafts,model,source)
    assert not restore(drafts,out,next_source)
    assert not restore(drafts,out.with_name("koi.glb"),source)
    assert restore(drafts,out,source)
    assert out.read_bytes() == model.read_bytes()
    dest = drafts / (model.name + ".draft")
    dest.write_bytes(dest.read_bytes()[:-1])
    out.unlink()
    assert not restore(drafts,out,source) and not out.exists()
    save(drafts,model,next_source)
    assert not restore(drafts,out,source)
    assert restore(drafts,out,next_source)
    assert len(list(drafts.iterdir())) == 1
print("draft miss, hit, input invalidation, LOD isolation, corruption, atomic replacement OK")
