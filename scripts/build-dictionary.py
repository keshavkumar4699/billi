"""Builds the offline dictionary behind "tap a word".

Usage: python3 scripts/build-dictionary.py <wordnet folder> <gutenberg folder>

Takes WordNet 3.0 and keeps one or two short meanings for each single word that
either appears in the public-domain texts or is common in WordNet's own counts.
"""
import glob, json, re, sys
from collections import defaultdict

wn, texts = sys.argv[1], sys.argv[2]
seen = set()
for path in glob.glob(f'{texts}/*.txt'):
    seen |= set(re.findall(r'[a-z]+', open(path, encoding='latin1').read().lower()))

glosses = {}
for pos in ('noun', 'verb', 'adj', 'adv'):
    for line in open(f'{wn}/data.{pos}', encoding='utf8'):
        if line.startswith('  '):
            continue
        head, _, gloss = line.partition(' | ')
        offset, _, kind = head.split(' ')[:3]
        text = re.split(r'; "', gloss.strip())[0].strip().rstrip(';')
        glosses[(pos[0] if pos != 'adv' else 'r', offset)] = text

KIND = {'1': ('n', 'n'), '2': ('v', 'v'), '3': ('a', 'a'), '4': ('r', 'r'), '5': ('a', 'a')}
senses = defaultdict(list)
for line in open(f'{wn}/index.sense', encoding='utf8'):
    key, offset, number, count = line.split()
    lemma, rest = key.split('%')
    if not re.fullmatch(r'[a-z]{2,20}', lemma):
        continue
    label, pos = KIND[rest[0]]
    senses[lemma].append((int(count), -int(number), label, glosses[(pos, offset)]))

def short(text, limit=120):
    text = re.sub(r'^\((?:[^()]{1,40})\)\s*', '', text)
    if len(text) <= limit:
        return text
    cut = text[:limit]
    at = max(cut.rfind(';'), cut.rfind(','))
    return cut[:at] if at > 50 else cut.rsplit(' ', 1)[0] + '…'

SKIP = re.compile(r'obscene|vulgar|offensive|ethnic slur|disparaging|slang for', re.I)
out = {}
for lemma, entries in senses.items():
    entries.sort(reverse=True)
    entries = [e for e in entries if not SKIP.search(e[3])]
    if not entries or (lemma not in seen and entries[0][0] < 2):
        continue
    picked, kinds = [], set()
    for count, _, kind, gloss in entries:
        if kind in kinds or (picked and count == 0):
            continue
        kinds.add(kind)
        picked.append(f'{kind} {short(gloss)}')
        if len(picked) == 2:
            break
    out[lemma] = '\n'.join(picked)

irregular = {}
for pos in ('noun', 'verb', 'adj', 'adv'):
    for line in open(f'{wn}/{pos}.exc', encoding='utf8'):
        form, base = line.split()[:2]
        if base in out and form not in out and re.fullmatch(r'[a-z]+', form):
            irregular.setdefault(form, base)

json.dump({'words': out, 'forms': irregular}, open('assets/library/dictionary.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'words,', len(irregular), 'irregular forms')
