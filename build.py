#!/usr/bin/env python3
"""Builds the JinsB source from tweaks/ and site/. Usage: python3 build.py [-o folder]."""
import argparse, hashlib, html, json, pathlib, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent
INDEX = ("id", "name", "version", "author", "description", "section", "only", "app")
KINDS = {"switch", "slider", "text", "choice", "note"}

def dump(value):
    return json.dumps(value, ensure_ascii=False, indent=1)

def load(folder):
    package = json.loads((folder / "package.json").read_text())
    source = folder / package.pop("script", "tweak.js")
    package["icon"], script = source.with_name("icon.png"), source.read_text()
    for key in ("id", "name", "version"):
        if not package.get(key):
            sys.exit(f"{folder.name}: package.json needs {key}")
    version = __import__("re").search(r'^const VERSION = "([^"]+)"', script, __import__("re").M)
    if version and version[1] != package["version"]:
        sys.exit(f"{folder.name}: tweak.js says {version[1]}, package.json says {package['version']}")
    for pref in package.get("prefs", []):
        if pref.get("kind") not in KINDS or (pref["kind"] != "note" and not pref.get("key")):
            sys.exit(f"{folder.name}: bad setting {pref}")
    return package, script

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("-o", "--out", type=pathlib.Path, default=ROOT / "public")
    out = parser.parse_args().out
    for name in ("packages", "icons"):
        shutil.rmtree(out / name, ignore_errors=True)
        (out / name).mkdir(parents=True, exist_ok=True)
    source = json.loads((ROOT / "source.json").read_text())
    repo, cards = {**source, "icon": "icon.png", "packages": []}, []
    tweaks = [(*load(p.parent), p.parent.name) for p in ROOT.glob("tweaks/*/package.json")]
    for package, script, folder in sorted(tweaks, key=lambda t: t[0]["name"]):
        entry = {key: package[key] for key in INDEX if key in package}
        data = dump({**entry, "prefs": package.get("prefs", []), "script": script}).encode()
        entry["file"] = f"packages/{package['id']}-{package['version']}.json"
        entry["sha256"] = hashlib.sha256(data).hexdigest()
        (out / entry["file"]).write_bytes(data)
        if package["icon"].exists():
            entry["icon"] = f"icons/{package['id']}.png"
            shutil.copyfile(package["icon"], out / entry["icon"])
        repo["packages"].append(entry)
        text = {key: html.escape(entry.get(key, "")) for key in ("name", "version", "description", "icon")}
        cards.append('<li><div><h2>{name}</h2><p>{description}</p><small>{version}</small></div></li>'.format(**text))
    (out / "repo.json").write_text(dump(repo) + "\n")
    page = (ROOT / "site/page.html").read_text().replace("<!-- tweaks -->", "\n".join(cards))
    (out / "index.html").write_text(page)
    for name in ("style.css",):
        shutil.copyfile(ROOT / "site" / name, out / name)
    (out / ".nojekyll").touch()
    print(", ".join(f"{p['name']} {p['version']}" for p in repo["packages"]))

if __name__ == "__main__":
    main()
