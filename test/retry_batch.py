"""Integration: an interrupted QA pass may resume, but never skip reimport."""
import json
from pathlib import Path
import os
import shutil
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
asset = "savanna-elephant"
with tempfile.TemporaryDirectory(dir=root) as tmp:
    app = Path(tmp)
    for path in ("src", "tools", "test"):
        shutil.copytree(root/path, app/path)
    for path in ("docs","public","generated"):
        (app/path).mkdir()
    for path in ("package.json","package-lock.json","docs/assets.json","docs/build-inputs.json"):
        shutil.copyfile(root/path,app/path)
    (app/"node_modules").symlink_to(root/"node_modules")
    for file in (root/"public").glob("*.glb"):
        if not file.name.startswith(asset):
            os.link(file, app/"public"/file.name)
    manifest=app/"docs/build-inputs.json"
    before=manifest.read_bytes()
    check=app/"test/elephant.py"
    guard=check.read_bytes()
    check.write_bytes(guard+b'\nraise RuntimeError("interrupted QA probe")\n')
    def batch():
        run=subprocess.run([sys.executable,"tools/factory.py","--species",asset,"--resume"],
                           cwd=app,stderr=subprocess.STDOUT,stdout=subprocess.PIPE,text=True)
        print(run.stdout[-800:],flush=True)
        return run
    trial=batch()
    assert trial.returncode and "interrupted QA probe" in trial.stdout
    assert manifest.read_bytes()==before and not list((app/"public").glob(asset+"*.glb"))
    check.write_bytes(guard)
    retry=batch()
    assert not retry.returncode and retry.stdout.count("Resumed draft:")==3
    for name in json.loads(before)[asset]["outputs"]:
        assert (app/"public"/name).read_bytes()==(root/"public"/name).read_bytes()
    print("3 resumed LODs, full QA, byte-identical outputs")
