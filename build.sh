#!/bin/sh
set -eu
cd "$(dirname "$0")"
export PATH="$PWD/ZeppPlayer/node_modules/.bin:$PATH"
export PYTHONPATH="$PWD/zmake"
exec .venv/bin/python - "${1:-projects/classic-watchface}" <<'PY'
import json
import logging
import sys
from pathlib import Path
from zipfile import ZipFile
from zmake import ZMakeContext

project = Path(sys.argv[1]).resolve()
config = json.loads((project / 'app.json').read_text())
if config.get('runtime', {}).get('type', 0) != 0:
    raise SystemExit('This source build requires runtime.type = 0; type 2 requires QuickJS bytecode.')
logging.basicConfig(level=logging.WARNING)
ZMakeContext(project).process_project()
package = project / 'dist' / (project.name + '.bin')
with ZipFile(package) as archive:
    manifest = json.loads(archive.read('app.json'))
    entry = manifest['module']['watchface']['path'] + '.js'
    if manifest.get('runtime', {}).get('type', 0) != 0 or entry not in archive.namelist():
        raise SystemExit('Package runtime/entry mismatch: expected JS loader and ' + entry)
    if archive.testzip() is not None:
        raise SystemExit('Package ZIP integrity check failed')
print('Verified JS runtime and entry:', package)
PY
