
import hashlib
import json
import pathlib
import shutil

ROOT = pathlib.Path(__file__).parent
PUBLIC = ROOT / "public"

def main():
    shutil.rmtree(PUBLIC, ignore_errors=True)
    (PUBLIC / "packages").mkdir(parents=True)

    source = json.loads((ROOT / "source.json").read_text())
    repo = {**source, "packages": []}

    for folder in (ROOT / "tweaks").iterdir():
        manifest = folder / "package.json"
        script_file = folder / "tweak.js"

        if not manifest.exists() or not script_file.exists():
            continue

        package = json.loads(manifest.read_text())
        script = script_file.read_text()

        package_data = {
            **{k: package[k] for k in (
                "id", "name", "version", "author",
                "section", "description"
            ) if k in package},
            "prefs": package.get("prefs", []),
            "script": script
        }

        data = json.dumps(package_data, indent=1).encode()
        filename = f"packages/{package['id']}-{package['version']}.json"

        (PUBLIC / filename).write_bytes(data)

        repo["packages"].append({
            **{k: package[k] for k in (
                "id", "name", "version", "author",
                "section", "description"
            ) if k in package},
            "file": filename,
            "sha256": hashlib.sha256(data).hexdigest()
        })

    (PUBLIC / "repo.json").write_text(
        json.dumps(repo, indent=1)
    )

    shutil.copyfile(ROOT / "site/page.html", PUBLIC / "index.html")
    shutil.copyfile(ROOT / "site/style.css", PUBLIC / "style.css")

    print("JinsB repository built successfully")

if __name__ == "__main__":
    main()
