#!/usr/bin/env python3
"""Import the open-source TOEIC Service List (TSL 1.2, CC BY-SA 4.0) into public/data/vocab/tsl_vocab.json.

Source:
  https://raw.githubusercontent.com/TKomi/FlashCard-Data/master/tsl/TOEIC_Service_List.csv
  Original project: New General Service List Project (Browne, Culligan & Phillips) — CC BY-SA 4.0.

Usage:
  py scripts/import_tsl_vocab.py --limit 400 --audio-limit 30
  py scripts/import_tsl_vocab.py --limit 1250 --audio-limit 0
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import json
import re
import urllib.request
from pathlib import Path
from typing import Any

TSL_URL = (
    "https://raw.githubusercontent.com/TKomi/FlashCard-Data/master/tsl/TOEIC_Service_List.csv"
)
ROOT = Path(__file__).resolve().parent.parent
LOCAL_CSV = ROOT / "scripts" / "data" / "TOEIC_Service_List.csv"
FULL_ENRICHMENT_PATH = ROOT / "scripts" / "data" / "tsl_full_enrichment.json"
ENRICHMENT_PATH = ROOT / "scripts" / "data" / "tsl_top400_enrichment.json"
OUT_JSON = ROOT / "public" / "data" / "vocab" / "tsl_vocab.json"
AUDIO_DIR = ROOT / "public" / "audio" / "vocab"

SECTION_BY_UNIT: dict[str, str] = {
    "general-business": "sec-1",
    "offices": "sec-1",
    "personnel": "sec-1",
    "purchasing": "sec-2",
    "finance-budgeting": "sec-2",
    "corporate-dev": "sec-2",
    "travel": "sec-2",
    "dining-out": "sec-3",
    "entertainment": "sec-3",
    "manufacturing": "sec-3",
    "technical-areas": "sec-3",
    "housing-property": "sec-3",
    "health": "sec-3",
}

ACCENT_REPLACEMENTS = {
    "r\ufffdsum\ufffd": "résumé",
    "caf\ufffd": "café",
    "entr\ufffde": "entrée",
}


def slugify(word: str) -> str:
    s = word.lower()
    s = (
        s.replace("é", "e")
        .replace("è", "e")
        .replace("ê", "e")
        .replace("à", "a")
        .replace("'", "")
    )
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "word"


def normalize_word(raw: str) -> str:
    w = raw.strip()
    if w in ACCENT_REPLACEMENTS:
        return ACCENT_REPLACEMENTS[w]
    return w.replace("\ufffd", "e")


def ensure_csv() -> Path:
    LOCAL_CSV.parent.mkdir(parents=True, exist_ok=True)
    if LOCAL_CSV.exists() and LOCAL_CSV.stat().st_size > 1000:
        return LOCAL_CSV
    print(f"Downloading TSL 1.2 CSV from {TSL_URL} ...")
    urllib.request.urlretrieve(TSL_URL, LOCAL_CSV)
    return LOCAL_CSV


def load_tsl_rows(csv_path: Path) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    with csv_path.open("r", encoding="utf-8", errors="replace") as f:
        reader = csv.reader(f)
        for line in reader:
            if not line or len(line) < 2:
                continue
            word = normalize_word(line[0])
            try:
                rank = int(line[1])
            except ValueError:
                continue
            sfi = 0.0
            if len(line) > 2 and line[2]:
                try:
                    sfi = float(line[2])
                except ValueError:
                    sfi = 0.0
            rows.append({"word": word, "frequencyRank": rank, "sfi": sfi})
    rows.sort(key=lambda r: r["frequencyRank"])
    return rows


async def synthesize_audio_batch(items: list[dict[str, Any]], audio_limit: int) -> int:
    if audio_limit <= 0:
        return 0
    try:
        import edge_tts
    except ImportError:
        print("edge_tts not installed — skipping MP3 pre-generation (speechSynthesis fallback ready).")
        return 0

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    voices = ["en-US-AndrewMultilingualNeural", "en-GB-RyanNeural"]
    generated = 0
    for idx, item in enumerate(items[:audio_limit]):
        slug = slugify(item["word"])
        mp3_path = AUDIO_DIR / f"{slug}.mp3"
        public_url = f"/audio/vocab/{slug}.mp3"
        if mp3_path.exists() and mp3_path.stat().st_size > 500:
            item["audioUrl"] = public_url
            continue
        voice = voices[idx % len(voices)]
        try:
            communicate = edge_tts.Communicate(item["word"], voice=voice, rate="-6%")
            await communicate.save(str(mp3_path))
            item["audioUrl"] = public_url
            generated += 1
        except Exception as exc:  # pragma: no cover - network dependent
            print(f"  WARN audio failed for '{item['word']}': {exc}")
    return generated


def main() -> None:
    parser = argparse.ArgumentParser(description="Import TSL 1.2 vocabulary into JSON.")
    parser.add_argument("--limit", type=int, default=400, help="Number of words to export (default 400, max 1250).")
    parser.add_argument("--audio-limit", type=int, default=30, help="Pre-generate MP3 pronunciation for top N words.")
    parser.add_argument("--strict", action="store_true", help="Fail if any word lacks full enrichment or contains placeholders/duplicates.")
    args = parser.parse_args()

    csv_path = ensure_csv()
    rows = load_tsl_rows(csv_path)
    total_available = len(rows)

    enrichment: dict[str, dict[str, Any]] = {}
    enrich_source = FULL_ENRICHMENT_PATH if FULL_ENRICHMENT_PATH.exists() else ENRICHMENT_PATH
    if enrich_source.exists():
        raw_enrich = json.loads(enrich_source.read_text(encoding="utf-8"))
        for key, val in raw_enrich.items():
            enrichment[key.lower()] = val

    selected = rows[: max(1, min(args.limit, total_available))]
    items: list[dict[str, Any]] = []
    missing_enrichment: list[str] = []

    for r in selected:
        word = r["word"]
        rank = r["frequencyRank"]
        slug = slugify(word)
        pack_index = ((rank - 1) // 25) + 1
        pack_start = (pack_index - 1) * 25 + 1
        pack_end = min(total_available, pack_index * 25)
        cefr_level = "A2/B1" if rank <= 400 else "B1/B2" if rank <= 850 else "B2/C1"
        themes_cycle = list(SECTION_BY_UNIT.keys())
        info = enrichment.get(word.lower())
        if info:
            unit_id = info["unitId"]
            section_id = info.get("sectionId") or SECTION_BY_UNIT.get(unit_id, "sec-1")
            item = {
                "id": f"tsl-{rank:04d}-{slug}",
                "word": word,
                "partOfSpeech": info["partOfSpeech"],
                "translationFr": info["translationFr"],
                "exampleEn": info["exampleEn"],
                "exampleFr": info["exampleFr"],
                "tipFr": info.get("tipFr", f"Mot TSL #{rank} ({cefr_level})."),
                "unitId": unit_id,
                "sectionId": section_id,
                "frequencyRank": rank,
                "cefrLevel": cefr_level,
                "packIndex": pack_index,
                "packLabel": f"Top {pack_start}–{pack_end}",
            }
        else:
            missing_enrichment.append(word)
            unit_id = themes_cycle[rank % len(themes_cycle)]
            section_id = SECTION_BY_UNIT.get(unit_id, "sec-2")
            item = {
                "id": f"tsl-{rank:04d}-{slug}",
                "word": word,
                "partOfSpeech": "vocab",
                "translationFr": f"{word} (TSL #{rank})",
                "exampleEn": f"Please review the term '{word}' in this {unit_id} context.",
                "exampleFr": f"Veuillez revoir le terme « {word} » dans le contexte {unit_id}.",
                "tipFr": f"Mot officiel TSL 1.2 rang #{rank} ({cefr_level}).",
                "unitId": unit_id,
                "sectionId": section_id,
                "frequencyRank": rank,
                "cefrLevel": cefr_level,
                "packIndex": pack_index,
                "packLabel": f"Top {pack_start}–{pack_end}",
            }
        items.append(item)

    generated_audio = asyncio.run(synthesize_audio_batch(items, args.audio_limit))

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "source": "TOEIC Service List (TSL) 1.2 — Browne, Culligan & Phillips",
        "license": "CC BY-SA 4.0",
        "url": "https://www.newgeneralservicelist.com/",
        "totalAvailable": total_available,
        "count": len(items),
        "audioPregenerated": sum(1 for x in items if x.get("audioUrl")),
        "items": items,
    }
    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"Wrote {len(items)}/{total_available} TSL words to {OUT_JSON} "
        f"(new audio: {generated_audio}, missing enrichment: {len(missing_enrichment)})"
    )
    if missing_enrichment:
        print("Missing enrichment sample:", ", ".join(missing_enrichment[:15]))

    if args.strict:
        seen_ids: set[str] = set()
        seen_words: set[str] = set()
        strict_errors: list[str] = []
        if missing_enrichment:
            strict_errors.append(f"{len(missing_enrichment)} words missing enrichment")
        for it in items:
            wid = it["id"]
            wl = it["word"].lower()
            if wid in seen_ids:
                strict_errors.append(f"Duplicate id: {wid}")
            if wl in seen_words:
                strict_errors.append(f"Duplicate word: {wl}")
            seen_ids.add(wid)
            seen_words.add(wl)
            if it["partOfSpeech"] == "vocab" or not it["partOfSpeech"].strip():
                strict_errors.append(f"Bad partOfSpeech for {it['word']}: {it['partOfSpeech']}")
            for field in ("translationFr", "exampleEn", "exampleFr", "unitId", "cefrLevel"):
                val = str(it.get(field, "")).strip()
                if not val:
                    strict_errors.append(f"Empty {field} for {it['word']}")
            if "TSL #" in it["translationFr"] or "Please review the term" in it["exampleEn"]:
                strict_errors.append(f"Placeholder text in {it['word']}")
        if strict_errors:
            print("STRICT VALIDATION FAILED:")
            for e in strict_errors[:25]:
                print(" -", e)
            raise SystemExit(1)
        print(f"STRICT VALIDATION OK: {len(items)} entries clean (0 empty, 0 duplicate, 0 placeholder).")


if __name__ == "__main__":
    main()
