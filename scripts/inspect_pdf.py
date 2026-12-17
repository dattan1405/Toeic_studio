import os
from pypdf import PdfReader

PDF_PATH = r"e:\Hoctuvung\[BENZEN TOEIC] 500 từ vựng TOEIC MẤT GỐC (20 câu chuyện).pdf"
OUT_PATH = r"e:\Hoctuvung\data\raw_pdf_text.txt"

os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)

reader = PdfReader(PDF_PATH)
print(f"Total pages: {len(reader.pages)}")

non_empty = 0
with open(OUT_PATH, "w", encoding="utf-8") as f:
    for idx, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        if text.strip():
            non_empty += 1
        f.write(f"\n========== PAGE {idx} ==========\n")
        f.write(text)
        f.write("\n")

print(f"Non-empty pages: {non_empty}/{len(reader.pages)}")
print(f"Saved raw text to: {OUT_PATH}")
