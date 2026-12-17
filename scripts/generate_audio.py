"""
Generate pre-built US/UK/AU neural audio MP3s using Microsoft Edge Neural TTS (edge-tts).
Reads exact paths from e:\Hoctuvung\data\toeic_dataset.json and writes under e:\Hoctuvung\public_audio\.
Safe to re-run: automatically skips existing non-empty MP3 files.
"""
import asyncio
import json
from pathlib import Path
import edge_tts

DATASET_PATH = Path(r"e:\Hoctuvung\data\toeic_dataset.json")
AUDIO_ROOT = Path(r"e:\Hoctuvung\public_audio")

VOICE_US = "en-US-AriaNeural"
VOICE_UK = "en-GB-SoniaNeural"
EXAMPLE_VOICES = [
    "en-US-GuyNeural",
    "en-GB-RyanNeural",
    "en-AU-NatashaNeural",
    "en-US-AriaNeural",
]

CONCURRENCY = 10


async def synth_one(sem: asyncio.Semaphore, text: str, voice: str, out_path: Path, retries: int = 3) -> bool:
    if out_path.exists() and out_path.stat().st_size > 1000:
        return True
    out_path.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        for attempt in range(1, retries + 1):
            try:
                communicate = edge_tts.Communicate(text, voice, rate="-5%")
                await communicate.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 500:
                    return True
            except Exception as e:
                if attempt == retries:
                    print(f"[ERR] Failed ({voice}) {out_path.name}: {e}", flush=True)
                else:
                    await asyncio.sleep(1.0 * attempt)
    return False


async def main():
    dataset = json.loads(DATASET_PATH.read_text(encoding="utf-8"))
    sem = asyncio.Semaphore(CONCURRENCY)

    tasks = []
    seen_paths = set()

    for story in dataset:
        for v in story["vocabs"]:
            word = v["word"]
            us_rel = v["audio_us_path"]
            uk_rel = v["audio_uk_path"]
            ex_rel = v["example_audio_path"]

            if us_rel not in seen_paths:
                seen_paths.add(us_rel)
                tasks.append(synth_one(sem, word, VOICE_US, AUDIO_ROOT / us_rel))
            if uk_rel not in seen_paths:
                seen_paths.add(uk_rel)
                tasks.append(synth_one(sem, word, VOICE_UK, AUDIO_ROOT / uk_rel))

            ex_en = v.get("example_en", "").strip()
            if ex_en and ex_rel not in seen_paths:
                seen_paths.add(ex_rel)
                voice = EXAMPLE_VOICES[(story["story_number"] + v["index"]) % len(EXAMPLE_VOICES)]
                tasks.append(synth_one(sem, ex_en, voice, AUDIO_ROOT / ex_rel))

    print(f"Total audio files queued: {len(tasks)}", flush=True)
    done = 0
    ok = 0
    for coro in asyncio.as_completed(tasks):
        res = await coro
        done += 1
        if res:
            ok += 1
        if done % 150 == 0 or done == len(tasks):
            print(f"Progress: {done}/{len(tasks)} (success: {ok})", flush=True)

    print(f"Finished! {ok}/{len(tasks)} audio files ready in {AUDIO_ROOT}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
