#!/usr/bin/env python3
"""Publish local tree to xiaomonsteer/xiaobai via GitHub git-trees API.
Uploads only changed/new blobs, one commit on main. Usage: publish.py "msg" [root] [repo]"""
import base64, hashlib, os, sys
sys.path.insert(0, os.path.expanduser("~/workspace/custom-connectors/custom.github-org/bin"))
from github_api import request

ROOT = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.expanduser("~/workspace/xiaomonsteer-xiaobai")
REPO = sys.argv[3] if len(sys.argv) > 3 else "xiaomonsteer/xiaobai"
MSG = sys.argv[1]
SKIP_DIRS = {".git", "__pycache__", "node_modules", "_site"}

def git_sha(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

def call(method, path, body=None):
    r = request(method, path, body)
    if r["status"] not in (200, 201):
        raise SystemExit(f"{method} {path} -> {r['status']}: {str(r['body'])[:400]}")
    return r["body"]

ref = call("GET", f"/repos/{REPO}/git/ref/heads/main")
head_sha = ref["object"]["sha"]
commit = call("GET", f"/repos/{REPO}/git/commits/{head_sha}")
tree_sha = commit["tree"]["sha"]
tree = call("GET", f"/repos/{REPO}/git/trees/{tree_sha}?recursive=1")
remote = {e["path"]: e["sha"] for e in tree["tree"] if e["type"] == "blob"}

entries = []
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
    for fn in filenames:
        full = os.path.join(dirpath, fn)
        rel = os.path.relpath(full, ROOT)
        data = open(full, "rb").read()
        if remote.get(rel) == git_sha(data):
            continue
        blob = call("POST", f"/repos/{REPO}/git/blobs",
                    {"content": base64.b64encode(data).decode(), "encoding": "base64"})
        entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})
        print("upload", rel, len(data))
if not entries:
    print("nothing changed"); raise SystemExit(0)
new_tree = call("POST", f"/repos/{REPO}/git/trees",
                {"base_tree": tree_sha, "tree": entries})
new_commit = call("POST", f"/repos/{REPO}/git/commits",
                  {"message": MSG, "tree": new_tree["sha"], "parents": [head_sha]})
call("PATCH", f"/repos/{REPO}/git/refs/heads/main", {"sha": new_commit["sha"]})
print("committed", new_commit["sha"][:10], f"({len(entries)} files)")
