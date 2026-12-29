"""Fail after overwriting a GLB, adding another and updating the first manifest."""
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
import unittest
from unittest.mock import patch
import os
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"tools"))
from promotion import promote


class Promotion(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.stage = self.root / "stage"
        for path in (self.stage, self.root/"public", self.root/"docs"):
            path.mkdir()
        self.base = {"docs/assets.json": b"old manifest", "docs/build-inputs.json": b"old cache"}
        for name, data in self.base.items():
            (self.root/name).write_bytes(data)
        (self.root/"public/a.glb").write_bytes(b"original")
        for name in ["a.glb", "b.glb"]:
            (self.stage/name).write_bytes(b"new")

    def run_batch(self):
        promote(self.root,self.stage,["a.glb","b.glb"],b"new manifest",{},self.base)

    def test_partial_failure(self):
        replace = os.replace
        def fault(src,dest):
            if src == self.stage/"build-inputs.json":
                raise OSError("simulated failure")
            replace(src,dest)
        with patch("promotion.os.replace",fault), self.assertRaisesRegex(OSError,"simulated"):
            self.run_batch()
        for name, data in self.base.items():
            self.assertEqual((self.root/name).read_bytes(),data)
        self.assertEqual((self.root/"public/a.glb").read_bytes(),b"original")
        self.assertFalse((self.root/"public/b.glb").exists())
        self.assertFalse((self.root/".factory-recovery").exists())

    def test_other_batch(self):
        (self.root/"docs/assets.json").write_bytes(b"concurrent")
        with self.assertRaisesRegex(RuntimeError,"Another batch"):
            self.run_batch()
        self.assertEqual((self.root/"docs/assets.json").read_bytes(),b"concurrent")
        self.assertEqual((self.root/"public/a.glb").read_bytes(),b"original")

    def test_success(self):
        self.run_batch()
        self.assertEqual((self.root/"docs/assets.json").read_bytes(),b"new manifest")
        self.assertEqual((self.root/"docs/build-inputs.json").read_text(),"{}\n")
        for name in ["a.glb","b.glb"]:
            self.assertEqual((self.root/"public"/name).read_bytes(),b"new")
        self.assertFalse((self.root/".factory-recovery").exists())

if __name__ == "__main__":
    unittest.main()
