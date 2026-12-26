"""Collect the portable build and project source after npm run build."""
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
bundle = root / "Kani-Jung-Project.zip"
contents = [root / f for f in (
    "README.md", "TESTING.md", ".gitignore", "package.json", "package-lock.json",
    "tsconfig.json", "index.html", "Kani-Jung.html",
)]
for folder in ["src", "tools", "tests", "reference", "public/audio"]:
    contents.extend(q for q in sorted((root / folder).glob("*"))
                    if q.is_file() and not q.name.startswith("."))
if any(file.stat().st_size == 0 for file in contents):
    raise RuntimeError("Empty file in source package")

temporary = bundle.with_suffix(".zip.tmp")
with zipfile.ZipFile(temporary, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=8) as archive:
    for file in contents:
        archive.write(file, "Kani-Jung/" + file.relative_to(root).as_posix())

with zipfile.ZipFile(temporary) as archive:
    assert archive.testzip() is None
    assert len([name for name in archive.namelist() if name.endswith(".mp3")]) == 4
    assert archive.read("Kani-Jung/Kani-Jung.html") == (root / "Kani-Jung.html").read_bytes()
    assert not any("local-audio" in name or "node_modules" in name for name in archive.namelist())
temporary.replace(bundle)
print(f"Verified {len(contents)} files in {bundle.name}")
