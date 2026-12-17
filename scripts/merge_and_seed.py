import json
import re
from pathlib import Path

DATA_DIR = Path(r"e:\Hoctuvung\data")
OUT_DATASET = DATA_DIR / "toeic_dataset.json"
OUT_SEED_SQL = Path(r"e:\Hoctuvung\supabase\seed.sql")


def slugify(text: str) -> str:
    s = text.lower().strip()
    s = s.replace("é", "e").replace("è", "e")
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def sql_escape(s: str) -> str:
    return "'" + str(s).replace("'", "''") + "'"


all_stories = []
for part in range(1, 5):
    p = DATA_DIR / f"enriched_part{part}.json"
    chunk = json.loads(p.read_text(encoding="utf-8"))
    all_stories.extend(chunk)

all_stories.sort(key=lambda s: s["story_number"])
assert len(all_stories) == 20, f"Expected 20 stories, got {len(all_stories)}"

total_vocabs = 0
total_synonyms = 0
unique_words = set()
clean_stories = []

for s in all_stories:
    snum = s["story_number"]
    vocabs_clean = []
    for v in s["vocabs"]:
        word = v["word"].strip()
        slug = slugify(word)
        ex_slug = f"s{snum:02d}-{v['index']:02d}-{slug}"
        unique_words.add(slug)
        total_vocabs += 1
        syns = v.get("synonyms", [])
        total_synonyms += len(syns)

        vocabs_clean.append({
            "index": v["index"],
            "slug": slug,
            "word": word,
            "word_raw": v["word_raw"],
            "ipa_us": v["ipa_us"],
            "ipa_uk": v["ipa_uk"],
            "pos": v["pos"],
            "meaning_vi": v["meaning_vi"],
            "meaning_pdf": v["meaning_pdf"],
            "synonyms": syns,
            "word_family": v.get("word_family", []),
            "collocations": v.get("collocations", []),
            "example_en": v["example_en"],
            "example_vi": v["example_vi"],
            "audio_us_path": f"words/us/{slug}.mp3",
            "audio_uk_path": f"words/uk/{slug}.mp3",
            "example_audio_path": f"examples/{ex_slug}.mp3",
        })

    clean_stories.append({
        "story_number": snum,
        "title": s["title"],
        "content_marked": s["content_marked"],
        "vocab_count": len(vocabs_clean),
        "vocabs": vocabs_clean,
    })

OUT_DATASET.write_text(json.dumps(clean_stories, ensure_ascii=False, indent=2), encoding="utf-8")

# Generate Supabase seed.sql (idempotent)
sql_lines = [
    "-- Auto-generated seed for 20 TOEIC stories, 509 vocab items, and TOEIC synonyms",
    "begin;",
    "truncate table public.vocab_synonyms, public.vocabularies, public.stories restart identity cascade;",
    "",
]

vocab_id = 0
for s in clean_stories:
    sql_lines.append(
        f"insert into public.stories (id, title, content_marked, vocab_count) values "
        f"({s['story_number']}, {sql_escape(s['title'])}, {sql_escape(s['content_marked'])}, {s['vocab_count']});"
    )
    for v in s["vocabs"]:
        vocab_id += 1
        wf_json = json.dumps(v["word_family"], ensure_ascii=False)
        col_json = json.dumps(v["collocations"], ensure_ascii=False)
        sql_lines.append(
            "insert into public.vocabularies "
            "(id, story_id, item_index, slug, word, word_raw, ipa_us, ipa_uk, pos, meaning_vi, meaning_pdf, "
            "word_family, collocations, example_en, example_vi, audio_us_path, audio_uk_path, example_audio_path) values ("
            f"{vocab_id}, {s['story_number']}, {v['index']}, {sql_escape(v['slug'])}, {sql_escape(v['word'])}, "
            f"{sql_escape(v['word_raw'])}, {sql_escape(v['ipa_us'])}, {sql_escape(v['ipa_uk'])}, "
            f"{sql_escape(v['pos'])}, {sql_escape(v['meaning_vi'])}, {sql_escape(v['meaning_pdf'])}, "
            f"{sql_escape(wf_json)}::jsonb, {sql_escape(col_json)}::jsonb, "
            f"{sql_escape(v['example_en'])}, {sql_escape(v['example_vi'])}, "
            f"{sql_escape(v['audio_us_path'])}, {sql_escape(v['audio_uk_path'])}, {sql_escape(v['example_audio_path'])});"
        )
        for syn in v["synonyms"]:
            freq = syn.get("toeic_frequency", "high")
            if freq not in ("very_high", "high"):
                freq = "high"
            sql_lines.append(
                "insert into public.vocab_synonyms "
                "(vocab_id, synonym_word, pos, ipa, meaning_vi, paraphrase_note, toeic_frequency) values ("
                f"{vocab_id}, {sql_escape(syn['word'])}, {sql_escape(syn['pos'])}, {sql_escape(syn['ipa'])}, "
                f"{sql_escape(syn['meaning_vi'])}, {sql_escape(syn['paraphrase_note'])}, {sql_escape(freq)});"
            )

sql_lines.append("")
sql_lines.append(f"select setval(pg_get_serial_sequence('public.vocabularies', 'id'), {vocab_id});")
sql_lines.append("commit;")

OUT_SEED_SQL.write_text("\n".join(sql_lines), encoding="utf-8")

print(f"Merged dataset OK: 20 stories | {total_vocabs} vocab items ({len(unique_words)} unique) | {total_synonyms} TOEIC synonyms")
print(f"Dataset saved: {OUT_DATASET} ({OUT_DATASET.stat().st_size:,} bytes)")
print(f"Seed SQL saved: {OUT_SEED_SQL} ({OUT_SEED_SQL.stat().st_size:,} bytes)")
