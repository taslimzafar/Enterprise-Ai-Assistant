"""Start both loopback services. Stop only the processes started here."""
import os
from pathlib import Path
import subprocess
import sys
import time
import urllib.request
import webbrowser

root = Path(__file__).resolve().parent
web = root / "frontend"
env = dict(os.environ, LOCAL_WORKSPACE="1", NEXT_PUBLIC_LOCAL_MODE="1",
           NEXT_PUBLIC_API_URL="http://127.0.0.1:8000/api/v1", NEXT_TELEMETRY_DISABLED="1")
next_cli = ["node", "node_modules/next/dist/bin/next"]
url = "http://127.0.0.1:3000"
api = "http://127.0.0.1:8000/api/v1/ready"


def ready(endpoint):
    try:
        with urllib.request.urlopen(endpoint, timeout=15) as response:
            return response.status == 200
    except OSError:
        return False


def main():
    if ready(api) and ready(url + "/login"):
        webbrowser.open(url)
        return
    if ready(api) or ready(url + "/login"):
        sys.exit("A service is already running. Close it before restarting the workspace.")
    children = []
    try:
        children.append(subprocess.Popen([sys.executable, "local_server.py"], cwd=root / "backend"))
        children.append(subprocess.Popen(next_cli + ["dev", "--webpack", "-H", "127.0.0.1", "-p", "3000"], cwd=web, env=env))
        for _ in range(90):
            if any(child.poll() is not None for child in children):
                sys.exit("Service startup failed. Check the messages above.")
            if ready(api) and ready(url + "/login"):
                break
            time.sleep(1)
        else:
            sys.exit("Startup timed out. Check ports 3000 and 8000.")
        print("Local workspace at", url, "- press Ctrl+C here to stop.")
        webbrowser.open(url)
        while all(child.poll() is None for child in children):
            time.sleep(1)
    except KeyboardInterrupt:
        pass
    finally:
        for child in children:
            if child.poll() is None:
                child.terminate()


if __name__ == "__main__":
    main()
