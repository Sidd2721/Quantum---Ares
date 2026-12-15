"""Start and verify a loopback-only development stack from the Windows launcher."""
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import ProxyHandler, build_opener

HOST = "127.0.0.1"
ROOT = Path(__file__).resolve().parents[1]
http = build_opener(ProxyHandler({}))


def available_port(first):
    for port in range(first, first + 20):
        with socket.socket() as sock:
            try:
                sock.bind((HOST, port))
            except OSError:
                continue
            return port
    raise RuntimeError(f"No available local port starting at {first}")


def main():
    web = available_port(5174)
    api = available_port(8001)
    dashboard = f"http://{HOST}:{web}"
    backend = f"http://{HOST}:{api}"
    env = dict(os.environ, ENV="development", DATABASE_URL="sqlite:///./localhost_demo.db",
               CORS_ORIGINS=f"{dashboard},http://localhost:{web}", VITE_API_URL=backend,
               ENABLE_ML="false", SEED_DEMO="true")
    commands = [
        [sys.executable, "-m", "uvicorn", "saas_platform.backend.main:app",
         "--host", HOST, "--port", str(api)],
        ["node", "node_modules/vite/bin/vite.js", "--host", HOST, "--port", str(web), "--strictPort"],
    ]
    processes = []
    try:
        for command in commands:
            processes.append(subprocess.Popen(command, env=env, cwd=ROOT))
        deadline = time.monotonic() + 60
        ready = False
        while True:
            for process in processes:
                if process.poll() is not None:
                    raise RuntimeError(f"{process.args[0]} exited with code {process.returncode}")
            if not ready:
                try:
                    with http.open(backend + "/health", timeout=2) as response:
                        health = json.load(response)
                    with http.open(dashboard, timeout=2) as response:
                        page = response.read()
                    ready = health.get("db") == "ok" and b"QUANTUM-ARES" in page
                except (OSError, ValueError):
                    pass
                if ready:
                    print(f"Dashboard verified. Database OK. Open {dashboard}/")
                    print("Keep this window open. Press Ctrl+C to stop.")
                elif time.monotonic() >= deadline:
                    raise RuntimeError("Dashboard or database health check timed out.")
            time.sleep(0.5)
    except KeyboardInterrupt:
        return
    finally:
        for process in processes:
            if process.poll() is None:
                process.terminate()
            process.wait()


if __name__ == "__main__":
    main()
