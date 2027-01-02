"""
Makes the font files in assets/fonts from the originals in node_modules.

The originals draw some letters in overlapping pieces. Phones with an older Android show a faint mark where two pieces
meet, such as halfway up an l. Here every letter becomes one shape. Fraunces is also set to its softest, roundest cut,
and Rubik keeps only Latin and Cyrillic, because a phone has its own letters for every other script.

Needed only when a font is updated or added:
  pip install fonttools brotli skia-pathops
  python3 scripts/make-fonts.py
"""
import shutil
import tempfile
from pathlib import Path
from fontTools.merge import Merger
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.ttLib.removeOverlaps import removeOverlaps
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
EXPO, SOURCE, TO = ROOT / 'node_modules/@expo-google-fonts', ROOT / 'node_modules/@fontsource-variable', ROOT / 'assets/fonts'
STATIC = {
    'rubik': ['400Regular/Rubik_400Regular', '500Medium/Rubik_500Medium', '600SemiBold/Rubik_600SemiBold', '700Bold/Rubik_700Bold'],
    'literata': ['400Regular/Literata_400Regular', '400Regular_Italic/Literata_400Regular_Italic', '600SemiBold/Literata_600SemiBold'],
}
#: Latin, Cyrillic, punctuation, currency and a few signs.
KEEP = [*range(0x20, 0x530), *range(0x1E00, 0x1F00), *range(0x2000, 0x2070), *range(0x20A0, 0x20C0), *range(0x2100, 0x2200), 0x2212, 0x25CF]


def finish(font, name):
    removeOverlaps(font)
    for record in font['name'].names:
        if record.nameID == 5:
            record.string = f'{record.toUnicode()}; overlaps merged for billi'
    out = TO / f'{name}.ttf'
    font.flavor = None
    font.save(out)
    print(out.name, f'{out.stat().st_size // 1024} KB')


# The Open Font License lets us change and ship these, as long as the licence comes along.
TO.mkdir(parents=True, exist_ok=True)
for family, files in STATIC.items():
    shutil.copyfile(EXPO / family / 'LICENSE_FONT', TO / f'{family}-OFL.txt')
    for file in files:
        font = TTFont(EXPO / family / f'{file}.ttf')
        if family == 'rubik':
            options = Options(layout_features=['*'], name_IDs=['*'], notdef_outline=True)
            cut = Subsetter(options)
            cut.populate(unicodes=KEEP)
            cut.subset(font)
        finish(font, Path(file).name)

# Titles and big numbers: Fraunces, soft, bold, with its quirky letters off.
shutil.copyfile(SOURCE / 'fraunces/LICENSE', TO / 'fraunces-OFL.txt')
with tempfile.TemporaryDirectory() as tmp:
    parts = []
    for part in ('latin', 'latin-ext'):
        font = instantiateVariableFont(TTFont(SOURCE / f'fraunces/files/fraunces-{part}-full-normal.woff2'), {'opsz': 72, 'wght': 700, 'SOFT': 100, 'WONK': 0})
        font.flavor = None
        parts.append(f'{tmp}/{part}.ttf')
        font.save(parts[-1])
    finish(Merger().merge(parts), 'FrauncesSoft_700Bold')
