#!/usr/bin/env python3
"""Merge top 400 TSL enrichment JSON with modular rank 401–1,250 modules into tsl_full_enrichment.json."""

from __future__ import annotations

import csv
import importlib
import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from scripts.import_tsl_vocab import LOCAL_CSV, SECTION_BY_UNIT, normalize_word

TOP400_PATH = ROOT / "scripts" / "data" / "tsl_top400_enrichment.json"
OUT_PATH = ROOT / "scripts" / "data" / "tsl_full_enrichment.json"

VALID_POS = {"n.", "v.", "adj.", "adv.", "prep.", "conj.", "pron.", "phr."}
VALID_UNITS = set(SECTION_BY_UNIT.keys())
MODULES = [
    "scripts.tsl_enrichment.part_401_570",
    "scripts.tsl_enrichment.part_571_740",
    "scripts.tsl_enrichment.part_741_910",
    "scripts.tsl_enrichment.part_911_1080",
    "scripts.tsl_enrichment.part_1081_1250",
]

UNIT_TIP_FR: dict[str, str] = {
    "general-business": "Mot fréquent en contexte affaires (contrats, clients, projets).",
    "offices": "Vocabulaire clé de la vie de bureau (Parts 1, 3, 6 & 7).",
    "personnel": "Terme courant en RH (recrutement, contrats, formation).",
    "purchasing": "Indispensable pour commandes, livraisons et fournisseurs.",
    "finance-budgeting": "Fréquent dans les rapports financiers, factures et budgets.",
    "corporate-dev": "Utile pour les communiqués de stratégie et fusion.",
    "travel": "Mot clé en voyages d'affaires (vols, hôtels, trajets).",
    "dining-out": "Vocabulaire courant pour réservations et repas pro.",
    "entertainment": "Fréquent dans les annonces d'événements et salons.",
    "manufacturing": "Terme technique usine, qualité et sécurité.",
    "technical-areas": "Vocabulaire IT, maintenance et documentation technique.",
    "housing-property": "Courant dans les baux, locaux et travaux.",
    "health": "Utile pour les bilans santé, mutuelle et sécurité.",
}


def load_csv_words() -> list[tuple[int, str]]:
    rows: list[tuple[int, str]] = []
    with LOCAL_CSV.open("r", encoding="utf-8", errors="replace") as f:
        for line in csv.reader(f):
            if len(line) < 2:
                continue
            try:
                rank = int(line[1])
            except ValueError:
                continue
            rows.append((rank, normalize_word(line[0])))
    rows.sort(key=lambda r: r[0])
    return rows


def main() -> int:
    merged: dict[str, dict[str, Any]] = {}

    if TOP400_PATH.exists():
        raw_top = json.loads(TOP400_PATH.read_text(encoding="utf-8"))
        for k, v in raw_top.items():
            merged[k.lower()] = dict(v)

    added = 0
    errors: list[str] = []
    for mod_name in MODULES:
        mod = importlib.import_module(mod_name)
        entries = getattr(mod, "ENTRIES", [])
        for row in entries:
            if len(row) != 6:
                errors.append(f"{mod_name}: expected 6-tuple, got {row!r}")
                continue
            word, pos, tr_fr, unit_id, ex_en, ex_fr = row
            key = word.strip().lower()
            if pos not in VALID_POS:
                errors.append(f"Invalid POS '{pos}' for '{word}'")
            if unit_id not in VALID_UNITS:
                errors.append(f"Invalid unitId '{unit_id}' for '{word}'")
            if not tr_fr.strip() or not ex_en.strip() or not ex_fr.strip():
                errors.append(f"Empty field for '{word}'")
            if "TSL #" in tr_fr or "Please review the term" in ex_en:
                errors.append(f"Placeholder detected for '{word}'")
            if key in merged:
                errors.append(f"Duplicate word key '{key}' in {mod_name}")
            merged[key] = {
                "partOfSpeech": pos,
                "translationFr": tr_fr.strip(),
                "unitId": unit_id,
                "sectionId": SECTION_BY_UNIT[unit_id],
                "exampleEn": ex_en.strip(),
                "exampleFr": ex_fr.strip(),
                "tipFr": UNIT_TIP_FR.get(unit_id, "Mot officiel TSL 1.2 à maîtriser en contexte pro."),
            }
            added += 1

    csv_rows = load_csv_words()
    missing = [w for _, w in csv_rows if w.lower() not in merged]
    if missing:
        errors.append(f"Missing {len(missing)} CSV words: {', '.join(missing[:20])}")

    if errors:
        print("ERRORS:")
        for e in errors:
            print(" -", e)
        return 1

    OUT_PATH.write_text(json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: merged {len(merged)} TSL entries (added {added} new) -> {OUT_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
