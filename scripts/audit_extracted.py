import json

data = json.load(open(r"e:\Hoctuvung\data\raw_extracted.json", encoding="utf-8"))
s11 = [s for s in data if s["story_number"] == 11][0]
print("=== STORY 11 CONTENT ===")
print(s11["content"])
print("\n=== STORY 11 AROUND 17, 35 ===")
for v in s11["vocabs"]:
    if v["index"] in (16, 17, 18, 34, 35, 36):
        print(v)

print("\n=== SUSPICIOUS PHRASES (>3 words or empty or digits) ===")
for s in data:
    for v in s["vocabs"]:
        w = v["word_raw"]
        if not w or len(w.split()) > 3 or any(c.isdigit() for c in w):
            print(f"S{s['story_number']:02d}#{v['index']:02d}: {w!r} -> {v['meaning_pdf']!r}")
