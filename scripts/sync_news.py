"""Build the website news snapshot from the current TussiWorld content release."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
API = "https://api.github.com/repos/Nasheiloco/TussiWorld-Content/releases/latest"


def fetch(url, token=None):
    headers = {"User-Agent": "TussiWorld-Web"}
    if token:
        headers["Authorization"] = "Bearer " + token
        headers["Accept"] = "application/vnd.github+json"
    with urlopen(Request(url, headers=headers), timeout=45) as response:
        return json.load(response)


def main():
    token = os.environ.get("GITHUB_TOKEN")
    if not token and shutil.which("gh"):
        result = subprocess.run(
            ["gh", "api", "repos/Nasheiloco/TussiWorld-Content/releases/latest"],
            check=True, capture_output=True, text=True, encoding="utf-8"
        )
        release = json.loads(result.stdout)
    else:
        release = fetch(API, token)
    asset = next(a for a in release["assets"] if a["name"] == "current.json")
    manifest = fetch(asset["browser_download_url"])
    data = {
        "releaseTag": release["tag_name"],
        "news": manifest.get("news") or {},
        "newsHistory": manifest.get("newsHistory") or [],
    }
    serialized = json.dumps(data, ensure_ascii=False)
    (ROOT / "news.json").write_text(serialized + "\n", encoding="utf-8")
    (ROOT / "news-snapshot.js").write_text(
        "window.TUSSI_NEWS = " + serialized + ";\n", encoding="utf-8"
    )
    print("Website news synced from " + release["tag_name"])


if __name__ == "__main__":
    main()
