#!/bin/sh
set -eu
cd "$(dirname "$0")"
export PATH="$PWD/ZeppPlayer/node_modules/.bin:$PATH"
export PYTHONPATH="$PWD/zmake"
exec .venv/bin/python -c 'import logging; from pathlib import Path; from zmake import ZMakeContext; logging.basicConfig(level=logging.WARNING); ZMakeContext(Path("projects/classic-watchface").resolve()).process_project()'
