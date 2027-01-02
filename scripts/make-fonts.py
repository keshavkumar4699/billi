"""
Makes the font files in assets/fonts from the originals in @expo-google-fonts.

The originals draw some letters in overlapping pieces. Phones with an older Android show a faint mark where two pieces
meet, such as halfway up an l. Here every letter becomes one shape. Nothing else about the letters changes.

Needed only when a font is updated or added:
  pip install fonttools skia-pathops
  python3 scripts/make-fonts.py
"""
import shutil
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps

ROOT = Path(__file__).resolve().parent.parent
FROM, TO = ROOT / 'node_modules/@expo-google-fonts', ROOT / 'assets/fonts'
FONTS = {
    'baloo-2': ['500Medium/Baloo2_500Medium', '600SemiBold/Baloo2_600SemiBold', '700Bold/Baloo2_700Bold'],
    'literata': ['400Regular/Literata_400Regular', '400Regular_Italic/Literata_400Regular_Italic', '600SemiBold/Literata_600SemiBold'],
}

TO.mkdir(parents=True, exist_ok=True)
for family, files in FONTS.items():
    # The Open Font License lets us change and ship these, as long as the licence comes along.
    shutil.copyfile(FROM / family / 'LICENSE_FONT', TO / f'{family}-OFL.txt')
    for file in files:
        font = TTFont(FROM / family / f'{file}.ttf')
        removeOverlaps(font)
        for record in font['name'].names:
            if record.nameID == 5:
                record.string = f'{record.toUnicode()}; overlaps merged for billi'
        out = TO / f'{Path(file).name}.ttf'
        font.save(out)
        print(out.name, f'{out.stat().st_size // 1024} KB')
