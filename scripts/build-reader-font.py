"""Build a presentation-only Amiri derivative. Requires fonttools and brotli.
The source outlines, shaping tables, metrics, and Unicode mapping stay unchanged.
Only vowel/shadda/sukun glyphs receive a palette color; other signs use text color.
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.colorLib.builder import buildCOLR, buildCPAL
root = Path(__file__).resolve().parents[1]
font = TTFont(root / "public/fonts/AmiriQuran.ttf")
prefixes = ("fatha", "damma", "kasra", "shadda", "sukun", "openfatha", "opendamma", "openkasra")
marks = [g for g in font.getGlyphOrder() if g.startswith(prefixes)]
font["COLR"] = buildCOLR({g: [(g, 0)] for g in marks}, version=0)
font["CPAL"] = buildCPAL([[(155/255, 73/255, 56/255, 1)]])
for record in font["name"].names:
    names = {1: "Furqan Quran", 2: "Regular", 3: "Furqan Quran Regular 1.0", 4: "Furqan Quran Regular", 6: "FurqanQuran-Regular", 16: "Furqan Quran", 17: "Regular"}
    if record.nameID in names:
        record.string = names[record.nameID].encode(record.getEncoding())
font.flavor = "woff2"
font.save(root / "public/fonts/FurqanQuran.woff2")
print(f"Built Furqan Quran with {len(marks)} colored vowel glyphs.")
