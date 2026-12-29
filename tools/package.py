"""Package an existing Vite build, preserving binary stability for unchanged assets."""
import json
from pathlib import Path
import sys
from urllib.request import urlopen
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
dist = root / "dist"
version = json.loads((root / "package.json").read_text())["version"]
target = root / "docs" / f"field-{version}.zip"
files = {p.relative_to(dist).as_posix(): p for p in dist.rglob("*") if p.is_file()}
assert "index.html" in files and "era.js" in files
for model in json.loads((root / "docs/assets.json").read_text()):
    name = model["file"]
    assert files[name].read_bytes() == (root / "public" / name).read_bytes(), name
# Put volatile bundles last so asset offsets remain stable across UI builds.
ordered = sorted(files, key=lambda n: (not (root / "public" / n).is_file(), n))
tmp = target.with_suffix(".zip.tmp")
with ZipFile(tmp, "w") as archive:
    for name in ordered:
        item = ZipInfo(name)
        item.external_attr = 0o100644 << 16
        archive.writestr(item, files[name].read_bytes(), compress_type=ZIP_DEFLATED)
with ZipFile(tmp) as archive:
    assert set(archive.namelist()) == set(files)
    for name, path in files.items():
        data = path.read_bytes()
        assert archive.read(name) == data, name
        if "--preview" in sys.argv:
            with urlopen("http://127.0.0.1:3000/" + name, timeout=10) as resp:
                assert resp.read() == data, name
tmp.replace(target)
print(target.name, len(files), target.stat().st_size)
