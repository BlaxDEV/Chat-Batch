import json
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parent
config = json.loads((root / "manifest.json").read_text())
assert config["manifest_version"] == 2
assert set(config["permissions"]) - {"storage"} == set(config["content_scripts"][0]["matches"])
assert "optional_permissions" not in config
names = ["manifest.json", "acceso.html", "acceso.js", "trash.svg", *config["background"]["scripts"], *config["content_scripts"][0]["js"]]
names = list(dict.fromkeys(names))
with ZipFile(root / "gestor-de-chats-por-lotes.xpi", "w", ZIP_DEFLATED) as archive:
    for name in names:
        archive.write(root / name, name)
with ZipFile(root / "gestor-de-chats-por-lotes.xpi") as archive:
    assert archive.testzip() is None
    assert archive.namelist() == names and all(archive.read(name) == (root / name).read_bytes() for name in names)
