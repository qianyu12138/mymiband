from pathlib import Path
import bottle
import waitress
from zp_server import user_config, web_server

root = Path(__file__).resolve().parent
user_config.State.config = {"projects_path": str(root / "projects"), "check_updates": False}
user_config.State.is_loaded = True

if __name__ == "__main__":
    print("ZeppPlayer: http://127.0.0.1:3195", flush=True)
    waitress.serve(bottle.default_app(), host="127.0.0.1", port=3195)
