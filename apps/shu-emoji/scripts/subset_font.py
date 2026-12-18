"""Build the UI font after updating labels or the emoji data. The full font stays in source control."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
src = root / "src"
fonts = src / "assets" / "fonts"
inputs = [root / "index.html"] + sorted(p for p in src.rglob("*") if p.suffix in {".js", ".css", ".json"})
chars = set(range(32, 127))
for path in inputs:
    chars.update(map(ord, path.read_text(encoding="utf-8")))

font = TTFont(fonts / "ZCOOLKuaiLe.woff2", recalcTimestamp=False)
required = chars.intersection(font.getBestCmap())
options = subset.Options()
options.name_IDs = ["*"]
options.name_languages = ["*"]
builder = subset.Subsetter(options=options)
builder.populate(unicodes=required)
builder.subset(font)
# Keep the license inside the font, as plain text files cannot go into the offline ZIP.
font["name"].setName((fonts / "OFL.txt").read_text(encoding="utf-8"), 13, 3, 1, 1033)
target = fonts / "ZCOOLKuaiLe-ui.woff2"
font.save(target)
if not required.issubset(TTFont(target).getBestCmap()):
    raise RuntimeError("Missing glyphs in UI font")
print(f"{len(required)} characters, {target.stat().st_size} bytes")
