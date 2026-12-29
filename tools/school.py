"""Compatibility entry point for existing build instructions."""
import sys
from factory import build
sys.argv.extend(["--family", "school"])
build()
