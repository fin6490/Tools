#!/usr/bin/env python3
"""Put a folder into the owner's private storage, or bring one back.

  owner-files.py push SET DIR [--as PREFIX] [--swap OLD NEW]...   upload what's new, then make it live
  owner-files.py pull SET DIR                                     download a set
Needs OWNER_FILES_KEY: a long random string whose SHA-256 is in public.owner_file_keys and hasn't expired.
"""
import concurrent.futures as cf, hashlib, json, os, pathlib, sys, time, urllib.error, urllib.request
URL = "https://alysrhsucjhsrfhdkyco.supabase.co/functions/v1/owner-files"
KEY = os.environ["OWNER_FILES_KEY"].strip()
TYPES = {"html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json", "txt": "text/plain; charset=utf-8", "webp": "image/webp", "png": "image/png", "woff2": "font/woff2"}
TEXT = {"html", "js", "css"}

def call(method, data, headers=None, tries=4):
    for n in range(tries):
        try:
            r = urllib.request.Request(URL, data=data, method=method, headers={"x-upload-key": KEY, **(headers or {})})
            return json.load(urllib.request.urlopen(r, timeout=90))
        except urllib.error.HTTPError as e:
            if e.code < 500 or n == tries - 1: sys.exit(f"{e.code} {e.read()[:300]!r}")
        except OSError:
            if n == tries - 1: raise
        time.sleep(1.5 * (n + 1))
ask = lambda **q: call("POST", json.dumps(q).encode(), {"Content-Type": "application/json"})
sha = lambda b: hashlib.sha256(b).hexdigest()

def push(name, root, prefix, swaps):
    root, files, blobs = pathlib.Path(root), [], {}
    for p in sorted(root.rglob("*")):
        if not p.is_file() or "__pycache__" in p.parts or p.name.startswith("."): continue
        b, ext = p.read_bytes(), p.suffix[1:]
        if ext in TEXT:
            for a, z in swaps: b = b.replace(a.encode(), z.encode())
        h = sha(b); blobs[h] = (b, TYPES.get(ext, "application/octet-stream"))
        files.append({"path": prefix + p.relative_to(root).as_posix(), "sha": h, "type": blobs[h][1], "size": len(b)})
    need = ask(action="missing", shas=list(blobs))["missing"]
    print(f"{len(files)} files, {sum(f['size'] for f in files)/1048576:.1f} MB; {len(need)} to upload")
    with cf.ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda h: call("PUT", blobs[h][0], {"x-sha256": h, "x-file-type": blobs[h][1], "Content-Type": "application/octet-stream"}), need))
    version = sha("".join(f["path"] + f["sha"] for f in files).encode())[:12]
    print(ask(action="commit", set=name, version=version, files=files), version)

def pull(name, root):
    root = pathlib.Path(root).resolve(); got = ask(action="open", set=name)
    def one(f):
        b = urllib.request.urlopen(f["url"], timeout=90).read(); assert sha(b) == f["sha"], f["path"]
        p = (root / f["path"]).resolve(); assert p.is_relative_to(root); p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(b)
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(one, got["files"]))
    print(len(got["files"]), "files,", got["version"])

a = sys.argv[1:]
if len(a) < 3 or a[0] not in ("push", "pull"): sys.exit(__doc__)
if a[0] == "pull": pull(a[1], a[2])
else:
    prefix, swaps, r = "", [], a[3:]
    while r:
        if r[0] == "--as": prefix, r = r[1], r[2:]
        elif r[0] == "--swap": swaps.append((r[1], r[2])); r = r[3:]
        else: sys.exit(__doc__)
    push(a[1], a[2], prefix, swaps)
