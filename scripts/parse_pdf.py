import json
import re
from pathlib import Path

RAW_TEXT_PATH = Path(r"e:\Hoctuvung\data\raw_pdf_text.txt")
OUT_JSON_PATH = Path(r"e:\Hoctuvung\data\raw_extracted.json")

text = RAW_TEXT_PATH.read_text(encoding="utf-8")

pages = re.split(r"\n========== PAGE (\d+) ==========\n", text)
page_map = {}
for i in range(1, len(pages), 2):
    page_map[int(pages[i])] = pages[i + 1]

# Pure-ASCII Vietnamese words that might stand right before an English word
VIET_ASCII_STOPWORDS = {
    "tin", "nam", "lan", "mai", "hoa", "minh", "anh", "em", "chi", "co", "ca", "ba", "bo", "me",
    "va", "la", "da", "ra", "vo", "do", "ta", "di", "ai", "bi", "vi", "khi", "cho", "nhu", "nay",
    "hay", "nha", "nhi", "sau", "qua", "den", "len", "con", "mot", "hai", "bon", "tam",
    "mua", "ban", "lam", "xem", "noi", "nghe", "nghi", "tim", "nhin", "biet", "thay", "theo",
    "nhung", "cung", "rat", "nhieu", "khong", "trong", "ngoai", "tren", "duoi", "truoc", "cua",
    "voi", "tai", "ve", "tu", "se", "dang", "phai", "can", "nen", "muon", "duoc",
    "cong", "ty", "sep", "khach", "hang", "ngay", "thang", "tuan", "gio", "phut", "hom", "sang",
    "chieu", "toi", "dem", "moi", "cac", "may", "moc", "tien", "gia", "xe", "duong", "pho",
    "nho", "lon", "cao", "thap", "tot", "xau", "nhanh", "cham", "vui", "buon", "kho",
    "de", "rieng", "chung", "them", "bot", "het", "xong", "roi", "chua", "luon", "thuong",
    "doanh", "thu", "tham", "gia", "tung", "sao", "nhau", "xung", "quanh", "khap", "noi",
    "chuyen", "giao", "phat", "hanh", "khai", "truong", "tuyen", "dung", "nhan", "vien",
    "van", "phong", "hop", "dong", "khau", "tru", "thanh", "toan", "chi", "nhanh", "tru", "so",
    "v-airline", "benzen", "toeic", "ceo", "hr", "it", "vip", "abc",
}

ENG_TOKEN = r"(?:\([A-Za-zéÉ][A-Za-z0-9\-\'\/éÉ ]*\)|[A-Za-zéÉ][A-Za-z0-9\-\'\/éÉ]*)"

def extract_english_suffix(prefix: str) -> str:
    """Walk backwards word-by-word from the end of prefix, keeping only pure English tokens."""
    prefix = prefix.rstrip()
    # Split on whitespace while preserving parenthetical phrases like (the contract)
    # Tokenize keeping (...) together
    tokens = re.findall(r"\([^)]*\)|[^\s]+", prefix)
    collected = []
    for tok in reversed(tokens):
        # Strip trailing punctuation that wouldn't be part of English phrase only if it's leading punctuation
        # Check if token ends with sentence punctuation -> stop (unless it's the first collected? No, word is right before marker)
        raw_tok = tok
        # Leading punctuation like quotes or comma
        leading_punct = ""
        m_lead = re.match(r'^([,"\'\“\”\‘\’:\-;!?…]+)(.+)$', raw_tok)
        if m_lead:
            leading_punct = m_lead.group(1)
            raw_tok = m_lead.group(2)

        # Must be pure English (ASCII + é/É) and not contain Vietnamese diacritics or digits-only
        if not re.fullmatch(r"(?:\([A-Za-zéÉ][A-Za-z\-\'\/éÉ ]*\)|[A-Za-zéÉ][A-Za-z\-\'\/éÉ]*)", raw_tok):
            break

        # Stop if this is a known pure-ASCII Vietnamese word (and we already have at least 1 English token)
        if collected and raw_tok.lower() in VIET_ASCII_STOPWORDS:
            break

        collected.append(raw_tok)
        if leading_punct:
            break

    collected.reverse()
    # Also strip any leading stopword if >1 token
    while len(collected) > 1 and collected[0].lower() in VIET_ASCII_STOPWORDS:
        collected.pop(0)
    return " ".join(collected).strip()

stories = []

for pnum in sorted(page_map.keys()):
    if pnum <= 3:
        continue
    ptext = page_map[pnum]
    m_header = re.search(r"Story\s+(\d+)\s*:\s*([^\n]+)", ptext)
    if not m_header:
        continue

    story_num = int(m_header.group(1))
    story_title = re.sub(r"\s+", " ", m_header.group(2)).strip()

    after_header = ptext[m_header.end():]
    m_ex = re.search(r"\n\s*Exercise\b", after_header, re.IGNORECASE)
    body_and_glossary = after_header[:m_ex.start()] if m_ex else after_header

    m_gloss = re.search(r"\n\s*\(1\)\s*", body_and_glossary)
    if not m_gloss:
        story_body = body_and_glossary.strip()
        glossary_raw = ""
    else:
        story_body = body_and_glossary[:m_gloss.start()].strip()
        glossary_raw = body_and_glossary[m_gloss.start():].strip()

    lines = [ln.strip() for ln in story_body.splitlines()]
    paragraphs = []
    cur = []
    for ln in lines:
        if not ln:
            if cur:
                paragraphs.append(" ".join(cur))
                cur = []
        else:
            cur.append(ln)
    if cur:
        paragraphs.append(" ".join(cur))
    story_clean = re.sub(r"[ \t]+", " ", "\n\n".join(paragraphs))

    # Parse glossary
    glossary_flat = re.sub(r"\s+", " ", glossary_raw)
    gloss_matches = list(re.finditer(r"\((\d+)\)\s*", glossary_flat))
    glossary_map = {}
    for idx, gm in enumerate(gloss_matches):
        num = int(gm.group(1))
        start = gm.end()
        end = gloss_matches[idx + 1].start() if idx + 1 < len(gloss_matches) else len(glossary_flat)
        val = glossary_flat[start:end].strip()
        val = re.sub(r"[\s\-–—]+$", "", val).strip()
        glossary_map[num] = val

    valid_nums = set(glossary_map.keys())
    has_paren_markers = bool(re.search(r"\(1\)", story_clean))

    vocab_in_story = {}
    marker_spans = []  # (start_of_eng, end_of_marker, num, eng_word)

    if has_paren_markers:
        for m in re.finditer(r"\((\d+)\)", story_clean):
            num = int(m.group(1))
            if num not in valid_nums:
                continue
            eng = extract_english_suffix(story_clean[:m.start()])
            vocab_in_story[num] = eng
            marker_spans.append((m.start(), m.end(), num, eng))
    else:
        # Allow superscript attached to English letter/é/')' OR preceded by optional single space when matching next expected index
        # First pass: attached directly
        for m in re.finditer(r"(?<=[A-Za-zéÉ\)])(\d{1,2})(?![A-Za-z0-9])", story_clean):
            num = int(m.group(1))
            if num not in valid_nums or num in vocab_in_story:
                continue
            eng = extract_english_suffix(story_clean[:m.start()])
            if eng:
                vocab_in_story[num] = eng
                marker_spans.append((m.start(), m.end(), num, eng))

        # Second pass: for any missing valid_num, allow 1 space between English word and the number (e.g. "potential individual 17")
        missing = sorted(valid_nums - set(vocab_in_story.keys()))
        for num in missing:
            m = re.search(rf"(?<=[A-Za-zéÉ\)])\s+({num})(?![A-Za-z0-9])", story_clean)
            if m:
                eng = extract_english_suffix(story_clean[:m.start()])
                if eng:
                    vocab_in_story[num] = eng
                    marker_spans.append((m.start(), m.end(), num, eng))

    # Build clean tokenized story_content with standardized {{word|num}} markers for frontend rendering
    # Replace from right to left so offsets stay valid
    story_marked = story_clean
    # Sort spans descending by marker start
    for m_start, m_end, num, eng in sorted(marker_spans, key=lambda x: x[0], reverse=True):
        if not eng:
            continue
        # Find eng right before m_start
        prefix = story_marked[:m_start]
        prefix_r = prefix.rstrip()
        if prefix_r.endswith(eng):
            eng_start = len(prefix_r) - len(eng)
            story_marked = story_marked[:eng_start] + f"{{{{{eng}|{num}}}}}" + story_marked[m_end:]

    all_nums = sorted(valid_nums | set(vocab_in_story.keys()))
    items = []
    for n in all_nums:
        items.append({
            "index": n,
            "word_raw": vocab_in_story.get(n, ""),
            "meaning_pdf": glossary_map.get(n, ""),
        })

    stories.append({
        "story_number": story_num,
        "page": pnum,
        "title": story_title,
        "content_raw": story_clean,
        "content_marked": story_marked,
        "vocab_count": len(items),
        "vocabs": items,
    })

stories.sort(key=lambda s: s["story_number"])
OUT_JSON_PATH.write_text(json.dumps(stories, ensure_ascii=False, indent=2), encoding="utf-8")

total_vocabs = sum(s["vocab_count"] for s in stories)
total_missing_w = sum(len([v for v in s["vocabs"] if not v["word_raw"]]) for s in stories)
total_missing_m = sum(len([v for v in s["vocabs"] if not v["meaning_pdf"]]) for s in stories)
print(f"Extracted {len(stories)} stories, total {total_vocabs} vocab items. Missing words: {total_missing_w}, Missing meanings: {total_missing_m}")

suspicious = []
for s in stories:
    for v in s["vocabs"]:
        w = v["word_raw"]
        if not w or len(w.split()) > 4:
            suspicious.append((s["story_number"], v["index"], w, v["meaning_pdf"]))
print(f"Suspicious (>4 words or empty): {len(suspicious)}")
for item in suspicious:
    print(" ", item)
