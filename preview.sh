#!/bin/sh
set -eu
cd "$(dirname "$0")"
export PYTHONPATH="$PWD/ZeppPlayer"
exec .venv/bin/python preview.py
